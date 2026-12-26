// The two streets that leave town in the west, as the game drives them: Main Street straight on, Harbor Road from its bend round the hotel; further out both sway a
// little. The town's own ground ends at its edge (x -112); from there on they lie here, on a low bank over the meadow, up to the country beyond (far/plan.ts).
// And the hump across Harbor Road.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { THROUGH_LANES, trafficPose } from "../../world/trafficRoad";
import { materials, type Look } from "../materials";
import { streetLift } from "../far/plan";
import { inSquares, squaresOf } from "../squares";
import type { Stage } from "../stage";
import type { Lawn } from "../green/grass";
import { groundY, ROAD_Y } from "../town/ground";
import { ROAD_EDGES } from "../../../content/road";
import { WEST, base } from "../west/plan";

const END = -186, EDGE = -112;
interface Way { x: number[]; z: number[]; half: number }
/** the middle of a street, from its two lanes */
const way = (a: number, half: number, from: number): Way => { const x: number[] = [], z: number[] = []; for (let q = from; q >= END; q -= 0.8) { x.push(q); z.push((trafficPose(THROUGH_LANES[a], q).z + trafficPose(THROUGH_LANES[a + 1], q).z) / 2); } return { x, z, half }; };
let ways: Way[] | null = null; const all = () => (ways ??= [way(0, 5, EDGE), way(4, 4.5, EDGE)]);
/** (west of the town the meadow has a ground of its own, higher than the town's there) */
export const land = (x: number, z: number) => (x < WEST.x1 && x > WEST.x0 && z < WEST.z1 ? Math.max(groundY(x, z), base(x, z) + 0.012) : groundY(x, z));
/** (as low as the street it goes on from, a finger higher further out) */
const height = (x: number, z: number) => {
  const bank = 0.019 * Math.min(1, Math.max(0, (EDGE - x) / 7));
  return ROAD_Y + (x < -180 ? THREE.MathUtils.lerp(bank, streetLift(x, z), THREE.MathUtils.smoothstep(-x, 180, 184)) : bank);
};
/** how high one of these streets is at a place, or null: none there */
export function exitY(x: number, z: number): number | null {
  if (x > EDGE || x < END || z < -66 || z > 36) return null;
  // The knots are 80 cm apart in x but up to eleven metres apart on the
  // pharmacy bend. A wheel can be on the strip and far from either knot.
  for (const w of all()) {
    const r = w.half - 0.1;
    for (let i = 1; i < w.x.length; i++) {
      if (w.x[i] > x + r) continue;
      if (w.x[i - 1] < x - r) break;
      const dx = w.x[i] - w.x[i - 1], dz = w.z[i] - w.z[i - 1];
      const u = x - w.x[i - 1], v = z - w.z[i - 1];
      const t = Math.max(0, Math.min(1, (u * dx + v * dz) / (dx * dx + dz * dz)));
      if ((u - dx * t) ** 2 + (v - dz * t) ** 2 < r * r) return height(x, z);
    }
  }
  return null;
}
/** whether a place lies on one of them or within `by` metres: no tree may stand there */
export const outWest = (x: number, z: number, by: number) => x < EDGE + 4 && x > END - 20 && all().some((w) => { const i = Math.min(w.x.length - 1, Math.max(0, Math.round((w.x[0] - x) / 0.8))); return [-6, -3, 0, 3, 6].some((k) => { const j = Math.min(w.x.length - 1, Math.max(0, i + k)); return Math.hypot(x - w.x[j], z - w.z[j]) < w.half + by; }); });
/** Where Don Rigo's taxi stops at each way out of town (lift.ts): so far past the last house's line (m), so far right of the street's middle (avenida del Puerto in the west: by its kerb, the ruins' wall stands close beside it). */
export const STOPS: Record<string, [number, number]> = { "center-south": [0.6, 4.5], "main-west": [4.4, 3.95], "harbor-west": [4, 2.7], "oak-west": [4.6, 4.5], "main-east": [3.2, 4.8], "harbor-east": [1.4, 4.4], "oak-east": [3.4, 3.75] };
/** whether a place lies on such a turnout or within `by` metres: nothing may stand or grow there either */
export const turnout = (x: number, z: number, by: number) => ROAD_EDGES.some((e) => { const s = STOPS[e.id]; if (!s) return false; const X = Math.sin(e.outward), Z = Math.cos(e.outward), dx = x - e.x, dz = z - e.z, u = dx * X + dz * Z - s[0], w = dz * X - dx * Z; return Math.abs(u) < 7.5 + by && w > 0 && w < s[1] + 2.6 + by; });
/** The old pasture (maple/s5-hills) closed Main Street with a gate.
 * Its wall is loose country scenery, in its own draw ranges on both
 * sides of z = 0. Keep the houses that share the same mesh. */
export function clearExits(stage: Stage, sight: THREE.Box2[]) {
  for (const o of stage.far.group.children) {
    if (!(o instanceof THREE.Mesh) || !o.name.startsWith("real-far-built@-1,")) continue;
    // In the game the squares are made by the worker, before the vertex
    // arrays are released. A phone without thrift still has the vertices.
    const ranges = squaresOf(o) ?? squaresOf(inSquares(o, 45));
    if (!ranges) continue;
    const { box, at } = ranges;
    for (let b = 0; b < box.length; b += 6) {
      if (box[b] > -114.7 && box[b + 3] < -113.7 && box[b + 2] > -19 && box[b + 5] < 3)
        at[b / 3 + 1] = 0;
    }
  }

  // The copse, ferns and verge planting come after the gardener's outWest
  // check. Clear by the roots, including the instances for the sun.
  const root = new THREE.Vector2();
  for (const kind of stage.plants["kinds"]) {
    const keep = kind.at.filter(({ m }) => {
      const x = m.elements[12], z = m.elements[14];
      root.set(x, z);
      if (kind.big && sight.some(box => box.containsPoint(root))) return false;
      return !(x < EDGE && outWest(x, z, kind.big ? 2 : 1)) && !turnout(x, z, 0.6);
    });
    if (keep.length === kind.at.length) continue;
    kind.at = keep;
    const far = kind.far;
    if (far) {
      far.count = keep.length;
      keep.forEach(({ m }, i) => far.setMatrixAt(i, m));
      far.instanceMatrix.needsUpdate = true;
    }
  }
}

/** (Bit by bit, a few steps of the street at a time: how high they lie is asked for at some two thousand places, a hundred times at each.) */
export function* buildExits(look: Look, lawn: Lawn): Generator<void, THREE.Group> {
  const g = new THREE.Group(), mat = materials({ ...look, lightMap: null, open: true }); g.name = "real-exits"; lawn.dig(all().flatMap((w) => w.x.filter((_, i) => i % 3 === 0).map((x): [number, number, number, number, number] => [x, w.z[w.x.indexOf(x)], (w.half + 0.9) / 0.86, (w.half + 0.9) / 0.86, 0])));
  const strip = (name: string, rows: [number, number, number][][], tint: [number, number, number], y: number) => { const p: number[] = [], u: number[] = [], c: number[] = [], ix: number[] = [], n = rows[0].length; rows.forEach((r, j) => r.forEach(([a, b, h], i) => { p.push(a, h + y, b); u.push(a, -b); c.push(...tint, 1); if (i && j) { const q = j * n + i; ix.push(q - n - 1, q - 1, q - n, q - n, q - 1, q); } })); const e = new THREE.BufferGeometry(); e.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); e.setAttribute("uv", new THREE.Float32BufferAttribute(u, 2)); e.setAttribute("color", new THREE.Float32BufferAttribute(c, 4)); e.setIndex(ix); e.computeVertexNormals(); const N = e.getAttribute("normal"); if (N.getY(0) < 0) { const I = e.index!; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } e.computeVertexNormals(); } const m = new THREE.Mesh(e, mat(name)); m.receiveShadow = true; m.name = "real-exit-" + name; g.add(m); return m; };
  for (const w of all()) {
    const side = w.x.map((x, i) => { const a = Math.max(0, i - 1), b = Math.min(w.x.length - 1, i + 1), dx = w.x[b] - w.x[a], dz = w.z[b] - w.z[a], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; }), at = (i: number, o: number): [number, number, number] => { const x = w.x[i] + side[i][0] * o, z = w.z[i] + side[i][1] * o; return [x, z, height(x, z)]; }, rag = (i: number, s: number) => 0.22 * Math.sin(i * 1.7 + s) + 0.16 * Math.sin(i * 0.61 + s * 3);
    const rows = function* (row: (i: number) => [number, number, number][]) { const l: [number, number, number][][] = []; for (let i = 0; i < w.x.length; i++) { l.push(row(i)); if (i % 4 === 3) yield; } return l; };
    strip("asphalt", yield* rows((i) => Array.from({ length: 9 }, (_, j) => { const o = (j / 4 - 1) * w.half; return at(i, o + (j === 0 ? -rag(i, 1) * 0.4 : j === 8 ? rag(i, 2) * 0.4 : 0)); })), [0.98, 0.97, 0.96], 0);
    for (const s of [-1, 1]) strip("soil", yield* rows((i) => [0, 1, 2].map((j) => { const q = at(i, s * (w.half - 0.25 + j * 0.55 + (j ? rag(i, s) * j * 0.6 : 0))); return [q[0], q[1], q[2] - [0.012, 0.05, 0.215][j]] as [number, number, number]; })), [1.5, 1.35, 1.1], 0);
    for (let i = 2; i + 3 < w.x.length - 2; i += 7.5) { strip("mark", [0, 1, 2, 3].map((j) => [-0.07, 0.07].map((o) => at(Math.round(i) + j, o))), [0.78, 0.5, 0.09], 0.005); yield; }
  }
  // Oak's baked asphalt runs farther than its paint. Keep the 6 m rhythm
  // from the last dash in town to the first one in far/plan.ts.
  for (let x = EDGE - 1.7; x > -143; x -= 6) {
    strip("mark", [x, x - 2.8].map((a) => [37.93, 38.07].map((z) => [a, z, ROAD_Y])), [0.78, 0.5, 0.09], 0.005);
  }
  // the tope at x 28, as the two on Juárez are (town/props.ts)
  { /* (in the light that lies on the ground there: under the bare sky alone its yellow and grey were a bright blue in the shade) */ const F = look.field, sky = F ? F.map.clone() : null, lit = materials({ ...look, lightMap: sky }); if (sky) { sky.channel = 1; F!.map.addEventListener("dispose", () => sky.dispose()); }
    const x = 28, z0 = -59.1, z1 = -50.9, hump = (a: number, b: number, up: number, tint: [number, number, number]) => { const m = strip("concrete", [[-0.55, 0.021], [-0.3, 0.075], [0, 0.095], [0.3, 0.075], [0.55, 0.021]].map(([d, y]) => [[x + d, a, y + up], [x + d, b, y + up]] as [number, number, number][]), tint, 0), p = m.geometry.getAttribute("position"), u = new Float32Array(p.count * 2); for (let i = 0; F && i < p.count; i++) { u[i * 2] = THREE.MathUtils.clamp((p.getX(i) - F.at.x) * F.at.z, 0, 1); u[i * 2 + 1] = 0.008 + 0.484 * THREE.MathUtils.clamp((p.getZ(i) - F.at.y) * F.at.w, 0, 1); } m.geometry.setAttribute("uv1", new THREE.BufferAttribute(u, 2)); m.material = lit("concrete"); }; hump(z0, z1, 0, [0.8, 0.8, 0.78]); for (let i = 0; i < 9; i += 2) hump(z0 + (i * (z1 - z0)) / 9, z0 + ((i + 1) * (z1 - z0)) / 9, 0.005, [1.2, 0.8, 0.12]); }
  // (a computer draws all pieces of one kind at once: every yellow line on the ground was a call of its own)
  if (look.tier === "pc") { const by = new Map<string, THREE.Mesh[]>(); for (const m of g.children as THREE.Mesh[]) by.set(m.name, [...(by.get(m.name) ?? []), m]); for (const l of by.values()) { const e = l.length > 1 ? mergeGeometries(l.map((m) => m.geometry)) : null; if (!e) continue; const m = new THREE.Mesh(e, l[0].material); m.name = l[0].name; m.receiveShadow = true; for (const o of l) { g.remove(o); o.geometry.dispose(); } g.add(m); } }
  return g;
}
