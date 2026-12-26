// The reading seat of the library: the learner leans back in one of the two armchairs, headphones on, an open book in both hands,
// turns a page now and then and looks up for a moment. The game (library/readingSeat.ts) says which chair; its reader and its
// sound stay its own.
import { EDITION } from "../../../edition";
import * as THREE from "three";
import { LIBRARY_CHAIRS } from "../../world/libraryRoom";
import { BALL, CLA, FOOT, HEAD, NECK, Q4, S1, S2, S3, SIDE, THIGH, UP, V3, drift, frame, near, ss, turn, type Puppet, type V } from "../cars/puppet";
import { SERIF } from "../rooms/letters";
import { curve, soft } from "../rooms/shapes";
import { warm } from "../rooms/room";
import { hex } from "../rooms/set";
import { Me } from "./figure";
import { HandAt, type Handle, type Pose } from "./hands";
import { Things, type V3 as P3 } from "./things";
import type { Lens, Scene, Stage } from "./types";

/** What the game tells: which chair. */
export interface ReadingView { chair: number }
const W = 0.142, H = 0.212, THICK = 0.011, va = V3(), vb = V3(), qa = Q4(), qb = Q4();
/** A page of text as one sees it from an arm's length; what it says is nobody's book. */
const PAGES = EDITION.id === "en" ? [
  "No one expected news the morning the boat came in. Yet we all went down to the pier, coffee in hand. The water was still as glass. We could hear the oars from a long way off.",
  "Grandma looked out at the water. As a girl, she told me, she used to sit on this very spot and watch the boats go by. “A voyage starts long before the first wave,” she said.",
  "That afternoon I took Grandma’s map out of the drawer. A blue line ran from our town across the sea to an island with no name.",
  "I traced the line with my finger. On the far side of the island, where the paper had worn thin along a fold, I found a red dot. Beside it was a date.",
] : [
  "La mañana en que llegó el barco, nadie esperaba noticias. Sin embargo, todos bajaron al muelle con el café todavía en la mano. El mar estaba quieto como un espejo y se oían los remos desde lejos.",
  "La abuela miró el agua. Me contó que, de niña, se sentaba en ese mismo sitio a ver pasar los barcos. Entonces dijo que un viaje empieza mucho antes de la primera ola.",
  "Esa tarde saqué del cajón el mapa de la abuela. Había una raya azul que salía de nuestro pueblo y cruzaba el mar hasta una isla sin nombre.",
  "Seguí la raya con el dedo. Al otro lado de la isla, donde el papel ya estaba casi transparente de tanto doblarlo, encontré un punto rojo y, a su lado, una fecha.",
];
const page = (n: number) => (g: CanvasRenderingContext2D, w: number, h: number) => {
  g.fillStyle = "#f3ead6"; g.fillRect(0, 0, w, h); g.fillStyle = "#3a332b"; g.textBaseline = "middle"; const m = w * 0.12, px = h * 0.05, wide = w - 2 * m; let y = h * 0.12;
  if (n === 3) { g.textAlign = "center"; g.font = `${px * 1.35}px ${SERIF}`; g.fillText(EDITION.id === "en" ? "Chapter Five" : "Capítulo cinco", w / 2, h * 0.15); y = h * 0.27; }
  g.textAlign = "left"; g.font = `${px}px ${SERIF}`; let line = "";
  for (const word of PAGES[n - 1].split(" ")) { const next = line ? line + " " + word : word; if (g.measureText(next).width > wide) { g.fillText(line, m, y); y += h * 0.067; line = word; } else line = next; }
  g.fillText(line, m, y);
  g.textAlign = "center"; g.fillText(String(59 + n), w / 2, h * 0.945); const q = g.createLinearGradient(0, 0, w, 0), a = n % 2 ? [0, 1] : [1, 0]; q.addColorStop(a[1], "rgba(90,70,40,.34)"); q.addColorStop(Math.abs(a[1] - 0.16), "rgba(90,70,40,.05)"); q.addColorStop(a[0], "rgba(90,70,40,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h);
};
/** How high the open book lies `u` of the way from its middle to its edge: the pages arch. */
const arch = (u: number) => THICK * (0.25 + 0.95 * Math.sin(Math.min(1, u * 1.25) * Math.PI * 0.62)) * (1 - 0.22 * u);

/** The open book: its middle at 0, its pages to +z, its top to +y. */
function makeBook(T: Things) {
  const P = [T.pic(W, H, page(1)), T.pic(W, H, page(2)), T.pic(W, H, page(3)), T.pic(W, H, page(4))], N = 9, sheet = (s: number, z: number): P3[][] => [-0.5, 0.5].map((v) => Array.from({ length: N }, (_, i): P3 => { const u = s < 0 ? 1 - i / (N - 1) : i / (N - 1); return [s * u * W, v * H, arch(u) + z]; }));
  const book = T.make("book", (k) => { for (const s of [-1, 1]) { k.grid("pic", sheet(s, 0), { pic: P[s < 0 ? 0 : 1], lm: 8 }); for (const v of [-0.5, 0.5]) k.grid("plaster", [0, 1].map((b) => Array.from({ length: N }, (_, i): P3 => { const u = i / (N - 1); return [s * u * W, v * H, b ? arch(u) : 0]; })), { tint: [0.84, 0.79, 0.66], lm: 2, flip: s * v < 0 }); k.grid("plaster", [[-0.5, 0.5].map((v): P3 => [s * W, v * H, 0]), [-0.5, 0.5].map((v): P3 => [s * W, v * H, arch(1)])], { tint: [0.84, 0.79, 0.66], lm: 2, flip: s < 0 }); k.box("linen", s * (W + 0.004) / 2, -H / 2 - 0.004, -0.0016, W + 0.004, H + 0.008, 0.0032, { tint: hex("#1f4e5f"), lm: 7, bevel: 0.001, skip: "" }); } k.box("linen", 0, -H / 2 - 0.004, -0.0025, 0.016, H + 0.008, 0.005, { tint: hex("#1a4150"), lm: 4, skip: "" }); k.grid("linen", [[-0.003, 0.003].map((x): P3 => [x, -H / 2 + 0.02, 0.006]), [-0.003, 0.003].map((x): P3 => [x + 0.004, -H / 2 - 0.03, 0.004]), [-0.003, 0.003].map((x): P3 => [x + 0.001, -H / 2 - 0.05, -0.002])], { tint: hex("#cf6b52"), lm: 2 }); }, 0);
  // (the page that is turned: a grid of its own, bent as it goes over)
  const g = new THREE.PlaneGeometry(W * 0.985, H * 0.985, 14, 1), leaf = new THREE.Group(), src = book.children.find((o) => (o as THREE.Mesh).isMesh && ((o as THREE.Mesh).material as THREE.Material).name?.includes("pic")) as THREE.Mesh; const uv = g.getAttribute("uv"), b = g.clone(), put = (G: THREE.BufferGeometry, q: number[]) => { const o = G.getAttribute("uv"); for (let i = 0; i < o.count; i++) o.setXY(i, q[0] + (q[2] - q[0]) * uv.getX(i), q[1] + (q[3] - q[1]) * uv.getY(i)); };
  put(b, P[2]); put(g, P[1]); const mat = src.material as THREE.Material, L = new Float32Array(g.getAttribute("position").count * 2).fill(0.62), dress = (G: THREE.BufferGeometry) => { G.setAttribute("uv1", new THREE.BufferAttribute(L.slice(), 2)); G.setAttribute("color", new THREE.BufferAttribute(new Float32Array(G.getAttribute("position").count * 3).fill(1), 3)); }; dress(g); dress(b); { const i = b.getIndex()!; for (let j = 0; j < i.count; j += 3) { const a = i.getX(j); i.setX(j, i.getX(j + 1)); i.setX(j + 1, a); } const o = b.getAttribute("uv"), z = P[2]; for (let j = 0; j < o.count; j++) o.setX(j, z[0] + z[2] - o.getX(j)); }
  const front = new THREE.Mesh(g, mat), back = new THREE.Mesh(b, mat); leaf.add(front, back); leaf.visible = false; leaf.name = "leaf"; book.add(leaf);
  // The lifted sheet carries 61 and 62. Under it lie 60 and 63.
  // All four pictures sit side by side on the same row of the book's sheet.
  const pages = src.geometry.getAttribute("uv"), first = pages.clone(), middle = (P[0][2] + P[1][0]) / 2;
  let spread = 0;
  function show(t: number) {
    const next = t === 0 ? 0 : t === 1 ? 2 : 1;
    if (spread === next) return;
    spread = next;
    for (let i = 0; i < pages.count; i++) {
      const u = first.getX(i), side = u < middle ? 0 : 1;
      const lifted = side === 0 ? t === 1 : t > 0;
      pages.setX(i, lifted ? u + P[side + 2][0] - P[side][0] : u);
    }
    pages.needsUpdate = true;
  }
  /** `t`: 0 on the right (+x), 1 on the left. Returns where its free edge is. */
  const turnPage = (t: number) => { show(t); leaf.visible = t > 0 && t < 1; const a = Math.PI * t, bend = 1.25 * Math.sin(a) * (t < 0.5 ? 1 : 0.7), edge = V3(); for (const [G, off] of [[g, 0.0006], [b, -0.0006]] as const) { const p = G.getAttribute("position"), n = G.getAttribute("normal"), row = 15; for (let i = 0; i < row; i++) { const u = i / 14; let x = 0, z = 0; for (let j = 0; j < i; j++) { const d = a - bend * (j / 14 - 0.35); x += (Math.cos(d) * W * 0.985) / 14; z += (Math.sin(d) * W * 0.985) / 14; } const d = a - bend * (u - 0.35), nx = -Math.sin(d), nz = Math.cos(d); z += 0.004 + arch(u) * (1 - Math.sin(a) * 0.9); for (let j = 0; j < 2; j++) { p.setXYZ(j * row + i, x + nx * off, (0.5 - j) * H * 0.985, z + nz * off); n.setXYZ(j * row + i, nx * Math.sign(off), 0, nz * Math.sign(off)); } if (i === 14) edge.set(x, -H * 0.2, z); } p.needsUpdate = n.needsUpdate = true; } return edge; };
  return { book, turnPage };
}
/** Headphones over the head: `r` half the head's width at the ears, `h` from the ears to the crown. */
function makePhones(T: Things, r: number, h: number) {
  return T.make("headphones", (k) => { const band = curve(Array.from({ length: 9 }, (_, i): P3 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * (r + 0.018), Math.sin(a) * (h + 0.012), -0.004]; }), 3); k.tube("leather", band, 0.0085, 8, { tint: hex("#22303a"), lm: 4 }); k.tube("brass", band.slice(0, 5).map(([x, y, z]): P3 => [x + 0.004, y, z]), 0.004, 6, { tint: hex("#c39550"), lm: 1 }); for (const s of [-1, 1]) { soft(k, "leather", s * (r + 0.008), -0.042, 0, 0.026, 0.084, 0.072, { tint: hex("#1c2730"), lm: 5, e: 0.9, ev: 0.9, seg: 20, rows: 9 }); soft(k, "lacquer", s * (r + 0.026), -0.034, 0, 0.022, 0.068, 0.058, { tint: hex("#1f5a57"), lm: 5, e: 0.9, ev: 0.8, seg: 20, rows: 8 }); } }, 0);
}

export function readingScene(S: Stage): Scene<ReadingView> {
  const { r, tier, room, hero } = S, pc = tier === "pc", root = new THREE.Group(), T = new Things(r, room, [0.56, 0.48, 0.38], ["leather", "brass", "linen", "plaster", "lacquer"], 1024), me = new Me(hero), man = hero.who === "man", { book, turnPage } = makeBook(T), phones = makePhones(T, man ? 0.080 : 0.084, man ? 0.112 : 0.106); root.name = "real-reading"; root.add(book); room.scene.add(root); root.visible = false;
  const L = new HandAt(me, 0), R = new HandAt(me, 1), skin = hero.root.getObjectByName("hero-skin") as THREE.SkinnedMesh, head = skin.skeleton.bones.find((b) => /head/.test(b.name)) ?? skin.skeleton.bones[HEAD]; let on = false, t = 0, next = 7, chair = -1, up = 0, look = 0, turned = -1, back = false, seat = LIBRARY_CHAIRS[0]; const q0 = Q4(), at = V3();
  /** each hand holds its side of the book: the edge between thumb and fingers */
  const hold = (s: 0 | 1): Handle => ({ p: V3(s ? W - 0.002 : -W + 0.002, -H * 0.24, 0.004), up: V3(s ? -0.18 : 0.18, 1, 0).normalize(), palm: V3(s ? -0.94 : 0.94, 0.05, 0.34).normalize(), r: 0.0085, deep: 0.86, slant: 0.2 });
  const onBook = (s: 0 | 1) => (): Pose => (s ? R : L).poseOn(book, hold(s), 0, V3(s ? -0.62 : 0.62, -0.72, -0.35).transformDirection(hero.root.matrixWorld)); const edge = V3();
  /** Leaning back, the feet on the floor, one a little ahead; the head bent over the book. */
  const sit = (p: Puppet) => {
    for (const b of [S1, S2, S3, NECK, HEAD]) p.L[b].slerp(q0.identity(), 0.82); const lean = -0.36 + 0.012 * Math.sin(t * 0.9); turn(lean, 0, 0.0, qa); p.sit(va.set(0, 0.558, 0.08), qa); p.L[S1].premultiply(turn(0.10, 0, 0, q0)); p.L[S2].premultiply(turn(0.14, 0, 0, q0)); p.L[S3].premultiply(turn(0.12 + 0.012 * Math.sin(t * 1.35), 0, 0, q0)); const lift = ss(0, 1, look), side = 0.05 * drift(t * 0.7, 2); p.L[NECK].premultiply(turn(0.22 - 0.24 * lift, side + 0.35 * lift, 0, q0)); p.L[HEAD].premultiply(turn(0.24 - 0.30 * lift, side + 0.30 * lift, 0, q0)); for (const s of [0, 1]) p.L[CLA + s * SIDE].slerp(q0.identity(), 0.6); p.fk();
    for (const s of [0, 1] as const) { const o = s * SIDE, sd = s ? -1 : 1, x = sd * (s ? 0.135 : 0.155), z = s ? 0.76 : 0.66, yaw = sd * (s ? 0.10 : 0.22); turn(0, yaw, 0, qb); vb.copy(p.J[FOOT + o]).sub(p.J[BALL + o]).applyQuaternion(qb); vb.x += x; vb.y += p.J[BALL + o].y + 0.014; vb.z += z; p.limb(THIGH + o, vb, V3(sd * 0.14, 0.35, 1), qb); p.L[BALL + o].identity(); }
    for (const s of [0, 1]) { const o = UP + s * SIDE, sd = s ? -1 : 1; p.limb(o, va.set(sd * 0.17, -0.12, 0.34).add(p.P[o]), V3(sd * 0.7, -0.7, -0.3)); } p.fk();
  };
  return {
    ready: warm(r, pc, root, room.scene, new THREE.PerspectiveCamera()).catch(() => undefined).then(() => undefined), mine: true,
    enter() { on = true; root.visible = true; me.body = sit; me.on(); head.add(phones); phones.position.set(0, man ? 0.066 : 0.064, man ? 0.012 : 0.010); hero.things = false; hero.chat = false; t = 0; next = 7; look = up = 0; turned = -1; back = false; turnPage(0); L.forget(); R.forget(); L.idle = onBook(0); R.idle = onBook(1); },
    leave() { if (!on) return; on = false; root.visible = false; phones.removeFromParent(); me.body = null; me.off(); L.forget(); R.forget(); L.idle = R.idle = null; hero.things = true; hero.look = null; hero.ground = () => 0; turnPage(0); },
    feet: () => [[seat.x, seat.z, seat.rot, true]],
    update(f): Lens {
      const dt = f.dt; t += dt; seat = LIBRARY_CHAIRS[f.now.chair] ?? LIBRARY_CHAIRS[0]; if (chair !== f.now.chair) chair = f.now.chair; hero.root.position.set(seat.x, 0, seat.z); hero.root.rotation.y = seat.rot; hero.root.updateMatrixWorld(true); hero.ground = () => 0.012; hero.look = null;
      // ---- the book before them, moving a little with the breath
      const M = hero.root.matrixWorld; at.set(0.0, 0.858 + 0.003 * Math.sin(t * 1.35) + 0.004 * drift(t, 1), 0.455); frame(qa, va.set(-1, 0.012 * drift(t, 3), 0), vb.set(0, 0.62, -0.78)); book.position.copy(at).applyMatrix4(M); book.quaternion.copy(hero.root.quaternion).multiply(qa); book.updateMatrixWorld(true);
      // ---- every now and then they turn the page or turn back, or they look up from it
      if (turned < 0 && t > next) { if (Math.sin(t * 7.3) > -0.35) turned = 0; else { up = 1; next = t + 2.6; } if (up && turned >= 0) up = 0; } if (up && t > next) { up = 0; next = t + 6; } look = near(look, up, dt, 3);
      if (turned >= 0) {
        const start = turned === 0, side = back ? 0 : 1;
        turned += dt / 1.5;
        const u = ss(0.18, 0.86, turned);
        edge.copy(turnPage(back ? 1 - u : u));
        if (start) {
          const to = () => onEdge(side);
          (back ? L : R).do({ d: 0.3, to }, { d: 0.75, to }, { d: 0.5, to: onBook(side), lift: 0.03 });
        }
        if (turned >= 1) { turned = -1; back = !back; next = t + 9 + 5 * Math.abs(Math.sin(t)); }
      }
      // On the cut into reading both hands already hold the open book.
      // Later, including when a page turns, keep the ordinary hand timing.
      L.update(L.now ? dt : L.pace[0]); R.update(R.now ? dt : R.pace[0]); hero.update(dt, 0, 0, f.cam, f.size.y);
      // ---- the camera: near, a little from the side, with the lamp in the picture
      const c = f.cam, tall = f.size.x < f.size.y; if (!c.userData.fixed) { const a = seat.rot + (chair ? -0.62 : 0.72) + 0.03 * Math.sin(t * 0.11), d = tall ? 2.95 : 2.75, y = 1.32 + 0.02 * Math.sin(t * 0.17); c.position.set(seat.x + Math.sin(a) * d, y, seat.z + Math.cos(a) * d); c.lookAt(seat.x + 0.1 * Math.sin(seat.rot), tall ? 0.70 : 0.76, seat.z + 0.1 * Math.cos(seat.rot)); c.fov = tall ? 52 : 42; c.zoom = 1; c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(true); }
      return { focus: c.position.distanceTo(hero.head), aperture: 0.006 };
    },
    dispose() { this.leave(); room.scene.remove(root); phones.removeFromParent(); T.dispose(); },
  };
  function onEdge(side: 0 | 1): Pose { const p = hold(side); return (side ? R : L).poseOn(book, { ...p, p: V3(edge.x, edge.y, edge.z), palm: V3(side ? -0.75 : 0.75, 0.05, -0.5 + edge.z * 6).normalize() }, 0.15, V3(side ? -0.62 : 0.62, -0.6, -0.3).transformDirection(hero.root.matrixWorld)); }
}
