// The town's shapes from the first piece to the last number, without a page and without a graphics card: so they are made beside the page (worker.ts), behind the title page (ahead.ts), and nobody
// waits for them. What comes out are plain lists of numbers, handed over, not copied; town.ts makes meshes of them and gives them their materials.
import * as THREE from "three";
import { atOnce, bits } from "@/game/real/turns";
import type { Tier } from "@/game/real/materials";
import { squaresOf, type Squares } from "@/game/real/squares";
import { cells, short } from "@/game/real/thrift";
import { touches } from "@/game/real/touch";
import { View, type Sight } from "@/game/real/view";
import { buildTown, openFar, openWest } from "@/game/real/town/build";
import { ZONES, groundY, type Kits, type Zone } from "@/game/real/town/ground";
import { joined } from "@/game/real/town/join";
import { RIPPLES, written, type Written } from "@/game/real/town/lists";
import { dressWindows } from "@/game/real/town/panes";
import { POINTS, ripples } from "@/game/real/town/ripples";
import { distantTrim } from "../maple/s8-distance";

/** One mesh for a material in one part of town, split into squares for the camera. */
export interface Lump { /** (computers: all of them in one, join.ts) */ z: Zone | "all"; name: string; /** its material's name */ mat: string; /** name, numbers, how many a point, 0 to 1, half as long (16 bits) */ at: [string, THREE.TypedArray, number, boolean, boolean][]; x: THREE.TypedArray; lists?: [number, number][]; range: [number, number]; /** how large it is: middle and radius */ ball: [number, number, number, number]; cast: boolean; fine: boolean; sq: Squares | null }
export interface Town { lumps: Lump[]; /** what the camera must not go through */ sight: Sight; /** where things stand on the ground, eight numbers each (touch.ts) */ stands: Float64Array; /** what the houses have written down for others */ lists: Written; stat: Record<string, unknown>; /** the pieces themselves, for the tools that work out the light (only on the page) */ kits?: Kits }

/** `thrift`: as the game draws it (thrift.ts): short numbers, simpler lists for far away. */
export function townShapes(tier: Tier, thrift: boolean, progress?: () => void): Town { return atOnce(shaping(tier, thrift, progress)); }
/** Without a worker let the page draw and hear taps between the same pieces. */
export const townOnPage = (tier: Tier) => bits(shaping(tier, true));
function* shaping(tier: Tier, thrift: boolean, progress?: () => void): Generator<void, Town> {
  const K = buildTown(); progress?.(); yield; const all = Object.values(K), phone = tier === "phone", view = new View(all), stands = touches(all.flatMap((k) => k.pieces), groundY).filter((t) => t[0] > -112), stat: Record<string, unknown> = {}, lumps: Lump[] = [];
  const packed = []; for (const z of ZONES) { yield; progress?.(); packed.push(K[z].pack(2048)); } openWest(K); openFar(K); const g = new THREE.Group(), plain = new Map<string, THREE.Material>(), mat = (n: string) => { let m = plain.get(n); if (!m) plain.set(n, (m = new THREE.MeshBasicMaterial({ name: n }))); return m; }, of = new Map<THREE.Object3D, Zone>();
  // Pack the full surfaces first so that simplifying curves on phones retains their light.
  // Draw a district together to save calls. The small squares inside it let us
  // skip the far side of a block without losing the nearest shop.
  for (const [i,z] of ZONES.entries()) { yield;
    const lean = phone && (z === "east" || z === "south");
    const q = yield* K[z].making(mat, 2048, 0, phone, lean, true, true, true);
    // At the cab rank a single view takes in the pumps, the rental fleet
    // and most of Main Street. Switch to the two existing sketches sooner.
    if (phone) for (const mesh of q.children) {
      const sq = squaresOf(mesh as THREE.Mesh);
      if (!sq) continue;
      if (lean) sq.steps = mesh.userData.fine ? [7, 14] : [14, 36];
      if (lean && mesh.userData.fine) sq.end = 20;
      distantTrim(mesh as THREE.Mesh, sq);
    }
    stat[z] = [K[z].pieces.length, +packed[i].scale.toFixed(2), Math.round(q.children.reduce((a, o) => a + (o as THREE.Mesh).geometry.index!.count / 3, 0))]; for (const o of q.children.flatMap((o) => (phone && o.userData.fine && !o.userData.squares && (o as THREE.Mesh).geometry.index!.count > 21000 ? cells(o as THREE.Mesh, 22) : [o]))) { of.set(o, z); g.add(o); } if (thrift) K[z].pieces = []; progress?.(); /* (room for the next part) */ }
  dressWindows(g, view); RIPPLES.d = ripples(POINTS[tier]);
  for (const o of g.children as THREE.Mesh[]) { if (!(lumps.length % 16)) yield; const G = o.geometry; if (thrift) short(G); if (!G.boundingSphere) G.computeBoundingSphere(); const b = G.boundingSphere!, c = b.center; lumps.push({ z: of.get(o)!, name: o.name, mat: (o.material as THREE.Material).name, at: Object.entries(G.attributes).map(([k, a]) => [k, a.array, a.itemSize, a.normalized, !!(a as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute]), x: G.index!.array, lists: G.userData.lists, range: [G.drawRange.start, G.drawRange.count], ball: [c.x, c.y, c.z, b.radius], cast: o.castShadow, fine: !!o.userData.fine, sq: squaresOf(o) }); }
  return { lumps: thrift && !phone ? yield* joined(lumps) : lumps, sight: view.sight, stands: Float64Array.from(stands.flat()), lists: written(), stat, kits: thrift ? undefined : K };
}
/** The memory that goes along with something when it is sent. */
export function memory(t: object): ArrayBuffer[] { const l = new Set<ArrayBuffer>(), find = (v: unknown): void => { if (ArrayBuffer.isView(v)) l.add(v.buffer as ArrayBuffer); else if (v && typeof v === "object" && !(Array.isArray(v) && typeof v[0] === "number")) for (const q of Object.values(v)) find(q); }; find(t); return [...l]; }
