// The town's shapes from the first piece to the last number, without a page and without a graphics card: so they are made beside the page (worker.ts), behind the title page (ahead.ts), and nobody
// waits for them. What comes out are plain lists of numbers, handed over, not copied; town.ts makes meshes of them and gives them their materials.
import * as THREE from "three";
import type { Tier } from "../materials";
import { squaresOf, type Squares } from "../squares";
import { cells, short } from "../thrift";
import { touches } from "../touch";
import { View, type Sight } from "../view";
import { buildTown, openFar, openWest } from "./build";
import { ZONES, groundY, type Kits, type Zone } from "./ground";
import { RIPPLES, written, type Written } from "./lists";
import { dressWindows } from "./panes";
import { POINTS, ripples } from "./ripples";

/** One mesh to be: a material, a part of town, a square of `CELL` metres. */
export interface Lump { z: Zone; name: string; /** its material's name */ mat: string; /** name, numbers, how many a point, 0 to 1, half as long (16 bits) */ at: [string, THREE.TypedArray, number, boolean, boolean][]; x: THREE.TypedArray; lists?: [number, number][]; range: [number, number]; /** how large it is: middle and radius */ ball: [number, number, number, number]; cast: boolean; fine: boolean; sq: Squares | null }
export interface Town { lumps: Lump[]; /** what the camera must not go through */ sight: Sight; /** where things stand on the ground, eight numbers each (touch.ts) */ stands: Float64Array; /** what the houses have written down for others */ lists: Written; stat: Record<string, unknown>; /** the pieces themselves, for the tools that work out the light (only on the page) */ kits?: Kits }
const CELL = 48;

/** `thrift`: as the game draws it (thrift.ts): short numbers, simpler lists for far away. */
export function townShapes(tier: Tier, thrift: boolean): Town {
  const K = buildTown(), all = Object.values(K), phone = tier === "phone", view = new View(all), stands = touches(all.flatMap((k) => k.pieces), groundY).filter((t) => t[0] > -112), stat: Record<string, unknown> = {}, lumps: Lump[] = [];
  const packed = ZONES.map((z) => K[z].pack(2048)); openWest(K); openFar(K); const g = new THREE.Group(), plain = new Map<string, THREE.Material>(), mat = (n: string) => { let m = plain.get(n); if (!m) plain.set(n, (m = new THREE.MeshBasicMaterial({ name: n }))); return m; }, of = new Map<THREE.Object3D, Zone>();
  // (one mesh a material, a part of town and a square; phones: the heaviest of the small things in smaller squares, so that only those near by and in the picture are drawn)
  ZONES.forEach((z, i) => { const q = K[z].build(mat, 2048, CELL, phone, false, thrift); stat[z] = [K[z].pieces.length, +packed[i].scale.toFixed(2), Math.round(q.children.reduce((a, o) => a + (o as THREE.Mesh).geometry.index!.count / 3, 0))]; for (const o of q.children.flatMap((o) => (phone && o.userData.fine && !o.userData.squares && (o as THREE.Mesh).geometry.index!.count > 21000 ? cells(o as THREE.Mesh, 22) : [o]))) { of.set(o, z); g.add(o); } if (thrift) K[z].pieces = []; /* (room for the next part) */ });
  dressWindows(g, view); RIPPLES.d = ripples(POINTS[tier]);
  for (const o of g.children as THREE.Mesh[]) { const G = o.geometry; if (thrift) short(G); if (!G.boundingSphere) G.computeBoundingSphere(); const b = G.boundingSphere!, c = b.center; lumps.push({ z: of.get(o)!, name: o.name, mat: (o.material as THREE.Material).name, at: Object.entries(G.attributes).map(([k, a]) => [k, a.array, a.itemSize, a.normalized, !!(a as { isFloat16BufferAttribute?: boolean }).isFloat16BufferAttribute]), x: G.index!.array, lists: G.userData.lists, range: [G.drawRange.start, G.drawRange.count], ball: [c.x, c.y, c.z, b.radius], cast: o.castShadow, fine: !!o.userData.fine, sq: squaresOf(o) }); }
  return { lumps, sight: view.sight, stands: Float64Array.from(stands.flat()), lists: written(), stat, kits: thrift ? undefined : K };
}
/** The memory that goes along with it when it is sent. */
export function memory(t: Town): ArrayBuffer[] { const l = new Set<ArrayBuffer>(), find = (v: unknown): void => { if (ArrayBuffer.isView(v)) l.add(v.buffer as ArrayBuffer); else if (v && typeof v === "object") Object.values(v).forEach(find); }; for (const q of t.lumps) { for (const a of q.at) l.add(a[1].buffer as ArrayBuffer); l.add(q.x.buffer as ArrayBuffer); if (q.sq) find(q.sq); } find([t.sight.t, t.sight.from, t.sight.list, t.stands, t.lists.ripples]); for (const v of Object.values(t.lists.lists)) if (ArrayBuffer.isView(v)) find(v); return [...l]; }
