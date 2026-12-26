// The town on the small round map and on the map's page, drawn from the plan the town itself is built by (town/plan.ts, plants.ts): streets, pavements, roofs in
// their houses' colours, trees, the square, the beach. It is painted over the drawn game's own picture of the ground, on the same canvas, and that comes back
// when the style goes.
import * as THREE from "three";
import { useStore } from "../../../state/store";
import { PARK, SQUARE, WORLD } from "../../world/layout";
import { HARBOR_SURF, SURF_SPOT } from "../../world/surf";
import { PALMS, TREES } from "../green/where";
import { BLOCKS } from "../town/ground";
import { ADOQUIN, BENDS, EW, LOTS, NS, STEPS, WALL_Z } from "../town/plan";

const LAND = "#90b76c", WALKS = "#e2d9c4", STREET = "#8f938f", BRICK = "#c3a58c", SAND = "#efdfb6", SEA = "#3f8fb5", STONE = "#e6d3b0";
/** The canvas the game keeps its picture of the ground on: 6 pixels to a metre, from the shore (z0) to the last street. */
function ground(scene: THREE.Object3D): HTMLCanvasElement | null {
  let found: HTMLCanvasElement | null = null; const wide = WORLD.maxX - WORLD.minX;
  scene.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined, c = m && !Array.isArray(m) ? (m.map?.image as HTMLCanvasElement | undefined) : undefined; if (!found && c instanceof HTMLCanvasElement && c.width === wide * 6 && c.height > wide * 3) found = c; });
  return found;
}
export function paint(g: CanvasRenderingContext2D, k: number, z0: number) {
  const { minX, maxX, maxZ } = WORLD, box = (x0: number, za: number, x1: number, zb: number, c: string) => { g.fillStyle = c; g.fillRect(x0, za, x1 - x0, zb - za); }, round = (x0: number, za: number, w: number, d: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.roundRect(x0, za, w, d, r); g.fill(); }, disc = (x: number, z: number, r: number, c: string) => { g.fillStyle = c; g.beginPath(); g.arc(x, z, r, 0, 7); g.fill(); };
  const way = (p: [number, number][], w: number, c: string) => { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = "round"; g.lineCap = "round"; g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.stroke(); };
  g.save(); g.setTransform(k, 0, 0, k, -minX * k, -z0 * k); box(minX, z0, maxX, maxZ, LAND);
  // The park stops at the kerb where Main Street bends towards the harbour.
  round(PARK.x1, PARK.z1, PARK.x2 - PARK.x1, PARK.z2 - PARK.z1, 3, "#93b478"); const px = (PARK.x1 + PARK.x2) / 2, pz = (PARK.z1 + PARK.z2) / 2; way([[PARK.x1, pz], [PARK.x2, pz]], 2, STONE); way([[px, PARK.z1], [px, PARK.z2]], 2, STONE); disc(px, pz, 4, STONE);
  // The maps add Slate Cove west of this canvas and the island north of it.
  // Leave the sea the same blue at the join and the steps clear along the wall.
  const s = g.createLinearGradient(0, z0, 0, WALL_Z); s.addColorStop(0, SEA); s.addColorStop(0.22, "#8cc6cf"); s.addColorStop(0.34, "#f3ead0"); s.addColorStop(1, SAND); g.fillStyle = s; g.fillRect(minX, z0, maxX - minX, WALL_Z - z0);
  box(minX, WALL_Z, 124, -59.5, STONE);
  box(-97.2, WALL_Z, 124, WALL_Z + 0.45, "#c9b48e");
  for (const [a, b] of STEPS) box(a, WALL_Z - 0.6, b, WALL_Z + 0.5, "#fff6e0");
  // The Pier starts on the sand. Its restaurant lies just off the edge of the canvas.
  box(-31.5, z0, -28.5, -64, "#c2a074");
  box(-40.6, -71.6, -19.4, -68.6, "#c2a074");
  // Pavements first, then the streets. Harbor Road turns at both ends.
  const ALONG = EW.map(([z, w, a, b]) => [z, w, a, z === -55 ? 116 : b] as const);
  for (const [z, w, a, b] of ALONG) box(a, z - w / 2 - 3.2, b, z + w / 2 + 3.2, WALKS); for (const [x, w, a, b] of NS) box(x - w / 2 - 3.2, a, x + w / 2 + 3.2, b, WALKS); for (const b of BENDS) way(b.p, b.w + 6.4, WALKS);
  for (const [z, w, a, b] of ALONG) box(a, z - w / 2, b, z + w / 2, STREET); for (const [x, w, a, b] of NS) box(x - w / 2, a, x + w / 2, b, STREET);
  for (const [x0, za, x1, zb] of ADOQUIN) box(x0, za, x1, zb, BRICK);
  g.setLineDash([2.4, 2.4]);
  for (const [z, , a, b] of EW) if (z !== -8 && z !== -55) way([[a, z], [b, z]], 0.35, "#e9e2d0");
  g.setLineDash([]);
  // Harbor Surf. The board symbol on the round map sits on this roof.
  const { shack, approach } = HARBOR_SURF, [[rackX, rackZ], [supX, supZ], [kayakX, kayakZ]] = SURF_SPOT.boards;
  const left = shack.x - shack.w / 2, front = shack.z - shack.d / 2, steps = left + shack.w + 1.05;
  way([[steps, WALL_Z], [steps, approach.z], [approach.x, approach.z], [rackX, SURF_SPOT.start.z]], 1.35, "#dac39a");
  round(left + 0.5, front + 0.5, shack.w, shack.d, 0.3, "rgba(48,44,40,0.28)");
  round(left, front, shack.w, shack.d, 0.3, "#fbf3e2");
  round(left + 0.35, front + 0.35, shack.w - 0.7, shack.d - 0.7, 0.2, "#37817e");
  box(left + 0.6, front - 0.45, left + shack.w - 0.6, front, "#245554");
  round(rackX - 1.2, rackZ - 0.4, 2.4, 0.8, 0.3, "#37817e");
  for (const dx of [-0.45, 0.45]) round(supX + dx - 0.35, supZ - 1.4, 0.7, 2.8, 0.35, dx < 0 ? "#37817e" : "#fcf7e9");
  round(kayakX - 1.9, kayakZ - 0.5, 3.8, 1, 0.5, "#d79732");
  // the square with its paths and its kiosk
  round(SQUARE.x1, SQUARE.z1, SQUARE.x2 - SQUARE.x1, SQUARE.z2 - SQUARE.z1, 2, STONE); for (const [x, z] of [[11, -44], [32, -44], [11, -27], [32, -27]]) round(x, z, 13, 8.5, 2.4, "#93b478"); disc(30, -30, 4.6, "#f2e6cd"); disc(30, -30, 3.1, "#b5573f"); disc(30, -30, 0.7, "#f2e6cd");
  // the houses: a shade to the south-east, the roof in the wall's colour, its parapet, the awning where the door is
  // (the church on the square is no lot of its own)
  const HOUSES = [...LOTS, { x: 52, z: -41, w: 10, d: 9, h: 9, face: "w" as const, wall: "#e7b04a", trim: "#5b3318", awning: undefined }];
  for (const l of HOUSES) { const x = l.x - l.w / 2, z = l.z - l.d / 2, up = Math.min(2.6, l.h * 0.16); round(x + up, z + up, l.w, l.d, 0.6, "rgba(48,44,40,0.28)"); }
  for (const l of HOUSES) { const x = l.x - l.w / 2, z = l.z - l.d / 2; round(x, z, l.w, l.d, 0.6, "#fbf3e2"); round(x + 0.7, z + 0.7, l.w - 1.4, l.d - 1.4, 0.3, l.wall); g.fillStyle = "rgba(255,248,232,0.32)"; g.fillRect(x + 0.7, z + 0.7, l.w - 1.4, l.d - 1.4);
    g.fillStyle = l.awning ?? l.trim; const t = 1.1; if (l.face === "n") g.fillRect(x + 1, z - t, l.w - 2, t); else if (l.face === "s") g.fillRect(x + 1, z + l.d, l.w - 2, t); else if (l.face === "w") g.fillRect(x - t, z + 1, t, l.d - 2); else g.fillRect(x + l.w, z + 1, t, l.d - 2); }
  // trees: a shade, a crown, its light side
  const crown = (x: number, z: number, r: number, c: string, hi: string) => { disc(x + r * 0.3, z + r * 0.3, r, "rgba(48,52,40,0.25)"); disc(x, z, r, c); disc(x - r * 0.26, z - r * 0.26, r * 0.58, hi); };
  for (const [x, z, s2, kind] of TREES) crown(x, z, 2.5 * s2, kind === 0 ? "#c96f4c" : kind === 3 ? "#d3a63f" : "#6f9860", kind === 0 ? "#e08f63" : kind === 3 ? "#e8c463" : "#8ab276"); for (const [x, z] of PALMS) crown(x, z, 1.5, "#5f9068", "#86b57f");
  // Draw the bends over the last branches so the road stays clear at either end of town.
  // Harbor Road narrows by the hotel. Keep the asphalt between the same two kerbs one walks along.
  g.beginPath(); g.rect(minX, z0, maxX - minX, maxZ - z0);
  for (const b of BLOCKS) if (b.id === "hotel" || b.id === "point") {
    b.p.forEach(([x, z], i) => i ? g.lineTo(x, z) : g.moveTo(x, z)); g.closePath();
  }
  g.clip("evenodd");
  for (const b of BENDS) way(b.p, b.w, STREET);
  g.setLineDash([2.4, 2.4]);
  for (const b of BENDS) way(b.p, 0.35, "#ecd6a5");
  g.restore();
}
/** Paints the map; what it returns puts the game's own picture back. */
export function realMap(anything: THREE.Object3D): () => void {
  let top = anything; while (top.parent) top = top.parent; const c = ground(top), g = c?.getContext("2d"); if (!c || !g) return () => {};
  const was = document.createElement("canvas"); was.width = c.width; was.height = c.height; was.getContext("2d")!.drawImage(c, 0, 0); paint(g, 6, WORLD.maxZ - c.height / 6);
  const again = () => { const { hud, setHud } = useStore.getState(); setHud({ minimap: { ...hud.minimap } }); }; again(); // (the round map draws itself anew when its numbers are new)
  return () => { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(was, 0, 0); again(); };
}
