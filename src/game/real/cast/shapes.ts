// Everything about one of the cast that is pure arithmetic: skin, clothes, hair, brows, beard, and how much light gets where. No page, no graphics card: so it
// runs beside the page, in a worker (worker.ts, ahead.ts), and nobody waits for it. What it makes is put on bones and into its materials in cast.ts.
import * as THREE from "three";
import type { Tier } from "../materials";
import { normals } from "../person";
import { where } from "./cloth";
import { lists } from "./coarse";
import { fetchDraped, drapedShape } from "./drape";
import { Strips, browsAndLashes } from "./eyes";
import { Tufts, beards } from "./face";
import { growHair } from "./hair";
import { looseShapes } from "./locks";
import { Near, shadeUnder } from "./near";
import { Net, shapeOf, type F32, type N3, type Part, type Person } from "./net";
import { PEOPLE } from "./people";
import { dress, type Pictures } from "./wear";

export interface Shapes {
  who: Person; /** the head, which has expressions, and the rest (on phones first what is left of the head) */ head: THREE.BufferGeometry; skin: THREE.BufferGeometry[]; clothes: THREE.BufferGeometry; draped: THREE.BufferGeometry | null; hair: THREE.BufferGeometry | null; /** locks and single hairs */ loose: [THREE.BufferGeometry, THREE.BufferGeometry] | null;
  /** the tie round a braid */ band: { at: { c: N3; t: N3; o: N3; s: N3 }; r: number } | null; glass: THREE.BufferGeometry | null; brows: THREE.BufferGeometry; beard: THREE.BufferGeometry | null; hips: Float32Array; pictures: Pictures;
}
const rest0 = () => new Promise<void>((ok) => setTimeout(ok));
/** `at`: where the cast's files are; `breathe`: lets the page draw between two steps (only of use where it runs on the page itself). */
export async function shapesOf(tier: Tier, id: string, at: string, breathe: () => Promise<void> = rest0): Promise<Shapes> {
  const pc = tier === "pc", look = PEOPLE[id], [net, sewn] = await Promise.all([Net.load(`${at}cast.bin`), look.wear.draped ? fetchDraped(`${at}${id}-wear.bin`) : null]), who = await net.person(`${at}${look.body ?? id}.bin`), I = net.info, J = who.marks.joints, HD = net.bone("head"), hj = J[HD]; await breathe();
  // ---- skin: the head, which has expressions, and the rest, which has none. Fine where one looks from near (the face; on computers the
  // arms too), the net's own faces elsewhere, on the same points, one row over the other so that no gap opens
  const P = net.part("skin", 1), P0 = net.part("skin", 0), p = net.put(P, who.p), n = normals(P.surf, p), n0 = P0.surf.n * 3, C: Part = { ...P0, q: P.q.slice(0, n0) as F32 }, armOf = (i: number) => { let a = 0; for (let j = 0; j < 4; j++) { const b = P.si[i * 4 + j]; if ((b > 6 && b < 10) || (b > 14 && b < 18) || b > 21) a += P.sw[i * 4 + j]; } return a; };
  const hung = sewn ? await drapedShape(sewn, pc, breathe) : null, { made: worn, tailor } = dress(net, who, hung ? { ...look.wear, top: undefined, apron: undefined } : look.wear, tier, { p, n, part: P, arm: (i) => armOf(i) > 0.5 }), covered = hung?.under(P), under = Array.from({ length: P.surf.n }, (_, i) => !!covered?.[i] || worn.hides(where([P.q[i * 3], P.q[i * 3 + 1], P.q[i * 3 + 2]], armOf(i)))); await breathe();
  const some = (Q: Part, test: (v: number) => boolean) => (f: number) => { for (let j = 0; j < 4; j++) if (test(Q.surf.f[f * 4 + j])) return true; return false; }, up = (v: number) => P.q[v * 3 + 1] > 1.405 && Math.abs(P.q[v * 3]) < 0.115, front = (v: number) => up(v) && P.q[v * 3 + 2] > 0.062 && P.q[v * 3 + 1] > 1.445 && P.q[v * 3 + 1] < 1.625, bare = (v: number) => !under[v], M = net.morphs(P), M0 = { d: M.d.map((d) => d.subarray(0, n0) as F32), n: M.n.map((d) => d.subarray(0, n0) as F32) }, pick = (Q: Part, keep: (f: number) => boolean, mo?: { d: F32[]; n: F32[] }) => shapeOf(Q, p, n, keep, mo), first1 = (Q: Part, f: number, t: (v: number) => boolean) => t(Q.surf.f[f * 4]);
  const skin: THREE.BufferGeometry[] = [], head = pick(P, pc ? (f) => first1(P, f, up) : some(P, front), M); if (!pc) skin.push(pick(C, (f) => some(C, up)(f) && !(["0", "1", "2", "3"].every((j) => front(C.surf.f[f * 4 + +j]))), M0));
  const rest = (Q: Part, keep: (f: number) => boolean) => pick(Q, (f) => !first1(Q, f, up) && some(Q, bare)(f) && keep(f)); skin.push(pc ? rest(P, () => true) : rest(C, () => true)); /* (hands, too: they lie on the counter before you) */
  const heads = pc ? [head] : [head, skin[0]]; await breathe();
  // ---- hair, lying on all that is under it; what it covers gets less light
  const made = growHair(net, P, who, p, n, look.hair, tailor.worn, tailor.garb, tier), edge = new Float32Array(net.n); for (const s of [0, 1]) I.lids.slice(0, 3).forEach((r, j) => r.forEach((v, i) => { edge[s ? net.other[v] : v] = (i < 7 || i > 22 ? [0.7, 1, 0.22 + 0.42 * Math.max(0, (look.face.eyeline ?? 0) - 0.7)] : [0.10, 0.34, 0.05])[j]; })); const rim = net.put1(P, edge); for (const g of [head, ...skin]) { const h = heads.includes(g), q = g.getAttribute("aQ"), a = new Float32Array(q.count * 2); if (h) { const ids = new Map<string, number>(); for (let i = 0; i < P.surf.n; i++) ids.set(`${P.q[i * 3]},${P.q[i * 3 + 1]},${P.q[i * 3 + 2]}`, i); for (let i = 0; i < q.count; i++) { const v = ids.get(`${q.getX(i)},${q.getY(i)},${q.getZ(i)}`) ?? 0; a[i * 2] = made?.scalp[v] ?? 0; a[i * 2 + 1] = rim[v]; } } g.setAttribute("aH", new THREE.BufferAttribute(a, 2)); } await breathe();
  const loose = look.hair.hung ? await looseShapes(`${at}${id}-hair.bin`, who, look.hair, tier, { head: HD, chest: net.bone("spine_03"), neckY: J[net.bone("neck_01")][1] }) : null; if (loose && made) made.points.push(...loose.points);
  if (made?.points.length) { const over = new Near(0.055).add(made.points, made.points); for (const g of [head, ...skin, worn.geo, ...(hung ? [hung.geo] : [])]) shadeUnder(over, g.getAttribute("position").array, g.getAttribute("normal").array, g.getAttribute("aO") as THREE.BufferAttribute, 0.055, pc ? 0.24 : 0.5); } await breathe();
  worn.glass?.translate(-hj[0], -hj[1], -hj[2]); const T = new Strips(); browsAndLashes(T, net, P, p, n, look.face, who.man, pc); let beard: THREE.BufferGeometry | null = null; if (look.face.beard) { const B = new Tufts(); beards(B, P, p, n, look.face, pc); beard = B.build(M, HD); }
  // (some metres away a phone draws them with a tenth of the triangles)
  if (!pc) { await breathe(); for (const g of [head, ...skin, worn.geo]) lists(g, 0.0008, 0.002); lists(hung?.geo, 0.0014, 0.003); await breathe(); lists(made?.geo, 0.0016, 0.0022); lists(loose?.shapes?.[0], 0.003, 0.005); }
  return { who, head, skin, clothes: worn.geo, draped: hung?.geo ?? null, hair: made?.geo.index?.count ? made.geo : null, loose: loose?.shapes ?? null, band: made?.band ?? null, glass: worn.glass ?? null, brows: T.build(M, HD), beard, hips: worn.hips, pictures: worn.pictures };
}
