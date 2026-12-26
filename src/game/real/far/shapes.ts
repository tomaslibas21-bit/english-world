// The shapes of the country beyond the town, made without a page (town/worker.ts) as the town's own are (town/shapes.ts): houses and what stands out there, wires, the land,
// the roads on it, the jungle's roof with the hills, the shallow water. far.ts makes meshes of them.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import type { Tier } from "../materials";
import { inSquares } from "../squares";
import { cells } from "../thrift";
import { Build, partOf, type Part } from "./build";
import { farTrees, jungleShape, shallowsShape } from "./green";
import { landShape, roadShape } from "./ground";
import { house } from "./houses";
import { H, MILPAS, PLOTS } from "./plan";
import { landmarks, poles, yards, type Wire } from "./things";

/** `wires`: their ends, and how thick each is there; `trees`: x, z and how wide the shade under each is. */
export interface Country { built: Part[]; cut: Part[]; wires: [Float32Array, Float32Array]; land: Part[]; roads: Part[]; jungle: Part[]; shallows: Part[]; trees: Float64Array; stat: Record<string, number> }
/** `thrift`: as the game draws it (only what one sees of it, square by square). */
export function countryShapes(tier: Tier, thrift: boolean): Country {
  const pc = tier === "pc", b = new Build(), cut = new Build(), W: Wire[] = [], plain = new THREE.MeshBasicMaterial();
  for (const p of PLOTS()) house(b, cut, p); yards(b, cut); poles(b, W, pc); landmarks(b, cut, W, pc);
  // maize: rows of cut-out plants
  for (const [x, z, w, d, a] of MILPAS) { const C = Math.cos(a), S = Math.sin(a), n = Math.round(d / (pc ? 2.4 : 4)); for (let i = 0; i <= n; i++) { const e = -d / 2 + (i * d) / n, p = (u: number): [number, number, number] => { const X = x + C * u + S * e, Z = z - S * u + C * e; return [X, H(X, Z) - 0.05, Z]; }; for (let u = -w / 2; u < w / 2 - 1; u += 8) { const A = p(u), B = p(Math.min(w / 2, u + 8)); cut.quad(A, B, [B[0], B[1] + 2.1, B[2]], [A[0], A[1] + 2.1, A[2]], "maize", [1, 1, 1], [0.35, 1], [i * 0.7, 0, i * 0.7 + 8, 3]); } } }
  const p: number[] = [], k: number[] = []; for (const [a, c, r] of W) { p.push(...a, ...c); k.push(r, r); }
  const one = (name: string, g: THREE.BufferGeometry) => { const o = new THREE.Mesh(g, plain); o.name = "real-far-" + name; return o; }, trees = farTrees(tier), land = one("land", landShape(tier)), roads = one("roads", roadShape(tier)), jungle = one("jungle", jungleShape(tier)), tri = (o: THREE.Mesh) => o.geometry.index!.count / 3, stat = { built: b.tris, cut: cut.tris, wires: W.length, land: tri(land), roads: tri(roads), jungle: tri(jungle), trees: trees.length };
  const pieces = (l: THREE.Mesh[], side = 0): Part[] => l.map((o) => partOf(side && (pc || thrift) ? inSquares(o, side) : o));
  // The woods around Maple Harbor fit in one short index. Keep the same 130 m squares on phones.
  const woods = pc || (thrift && EDITION.id === "en");
  return { built: pieces(b.meshes(plain, 150, "built"), 45), cut: pieces(cut.meshes(plain, 0, "cut"), pc ? 45 : 0), wires: [new Float32Array(p), new Float32Array(k)], land: pieces([land], 45), roads: pieces(pc ? [roads] : cells(roads, 130), 45), jungle: pieces(woods ? [jungle] : cells(jungle, 130), pc ? 65 : woods ? 130 : 0), shallows: [partOf(one("shallows", shallowsShape(tier)))], trees: Float64Array.from(trees.flatMap(([x, , z, s, , q]) => [x, z, (q.startsWith("palm") ? 2.6 : 4.4) * s])), stat };
}
