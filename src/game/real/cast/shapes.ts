// Everything about one of the cast that is pure arithmetic: skin, clothes, hair, brows, beard, and how much light gets where. No page, no graphics card: so it
// runs beside the page, in a worker (worker.ts, ahead.ts), and nobody waits for it. What it makes is put on bones and into its materials in cast.ts.
import * as THREE from "three";
import type { Tier } from "../materials";
import { normals } from "../person";
import { bandShapes, type Bands } from "./cards";
import { curlShapes } from "./curls";
import { reliefShapes } from "./relief";
import { where } from "./cloth";
import { lists } from "./coarse";
import { fetchDraped, drapedShape, type Pic } from "./drape";
import { Strips, browsAndLashes, lashes } from "./eyes";
import { Tufts, beards } from "./face";
import { onSheet } from "./photo";
import { growHair } from "./hair";
import { looseShapes } from "./locks";
import { Near, shadeUnder } from "./near";
import { Net, shapeOf, type Ears, type F32, type N3, type Part, type Person } from "./net";
import { PEOPLE, features, type Top } from "./people";
import { Sheet, YARN, cloth as printed, embroidery, vine } from "./prints";
import { dress, type Pictures } from "./wear";

export interface Shapes {
  who: Person; /** the head, which has expressions, and the rest (on phones first what is left of the head) */ head: THREE.BufferGeometry; skin: THREE.BufferGeometry[]; clothes: THREE.BufferGeometry; draped: THREE.BufferGeometry | null; hair: THREE.BufferGeometry | null; /** locks and single hairs */ loose: [THREE.BufferGeometry, THREE.BufferGeometry] | null; /** hair on bands (cards.ts) */ bands: Bands | null;
  /** the tie round a braid */ band: { at: { c: N3; t: N3; o: N3; s: N3 }; r: number } | null; glass: THREE.BufferGeometry | null; brows: THREE.BufferGeometry; beard: THREE.BufferGeometry | null; /** lashes one by one, for heads after photo-like pictures */ lashes: THREE.BufferGeometry | null; hips: Float32Array; /** how far belly and chest reach forward, every 4 cm from 0.8 m up */ front: Float32Array; pictures: Pictures; /** what is sewn or printed on clothes that were hung beforehand */ stitched: THREE.Texture | null;
}
const onArm = (g: THREE.BufferGeometry, i: number) => { const I = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"); let a = 0; for (let j = 0; j < 4; j++) { const b = I.getComponent(i, j); if ((b > 6 && b < 10) || (b > 14 && b < 18) || b > 21) a += W.getComponent(i, j); } return a > 0.3; };
/** How far belly and chest reach forward: `f` from 0.8 m up, every 4 cm. */
function forward(g: THREE.BufferGeometry, f: Float32Array, k: number) { const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const h = (p.getY(i) / k - 0.8) / 0.04; if (h < -0.5 || h > 15.4 || Math.abs(p.getX(i)) > 0.15 * k || p.getZ(i) < 0.05 || onArm(g, i)) continue; const j = Math.round(h); f[j] = Math.max(f[j], p.getZ(i)); } }
/** How far clothes that were hung beforehand reach at the hips, added to what is known (`hips`). */
function round(g: THREE.BufferGeometry, hips: Float32Array, k: number) { const p = g.getAttribute("position"), R = new Float32Array(64); for (let i = 0; i < p.count; i++) { if (Math.abs(p.getY(i) - 0.86 * k) > 0.03 || onArm(g, i)) continue; const x = p.getX(i), z = p.getZ(i) - 0.005 * k, a = Math.round(((Math.atan2(x, z) / 6.2832 + 1) % 1) * 64) % 64; R[a] = Math.max(R[a], Math.hypot(x, z)); } for (let i = 0; i < 64; i++) hips[i] = Math.max(hips[i], R[i]); }
/** What is sewn or printed on a blouse (people.ts: `sewn`, `vine`, `print`), as a picture for `draped`. */
function picture(t: Top | undefined, tier: Tier): Pic | null {
  if (t?.print) { const m = printed(...t.print); return { tex: m.t, size: m.m }; } if (!t?.sewn && !t?.vine) return null;
  const sheet = new Sheet(tier === "pc" ? 1024 : 512), [w, y0, h] = t.sewn?.at ?? [0.15, 1.225, 0.15], R = t.sewn ? sheet.add(960, 420, embroidery({ ...YARN, ...t.sewn.yarn }, 960, 420, t.sewn.hole)) : sheet.add(300, 300, vine(...t.vine!));
  return { tex: sheet.texture(), at: (x, y, z) => { const u = 0.5 + x / w, v = 1 - (y + Math.max(0, 0.018 - z) * 3 - y0) / h; return [R[0] + R[2] * u, R[1] + R[3] * v, z > -0.03 + 0.055 * Math.min(1, Math.max(0, (Math.abs(x) - 0.095) / 0.02)) && u > 0 && u < 1 && v > 0 && v < 1 ? 1 : 0]; } };
}
/** Somebody's own ears, put to the skin `g`. */
function withEars(g: THREE.BufferGeometry, E: Ears, sides: [F32, F32], bone: number): THREE.BufferGeometry {
  const n = E.n, idx: number[] = [], c0 = g.getAttribute("position").count, x0 = g.index!.array, more: Record<string, Float32Array> = {}, put = (k: string, w: number) => (more[k] = new Float32Array(n * 2 * w)), P = put("position", 3), N = put("normal", 3), Q = put("aQ", 3), O = put("aO", 1), W = put("skinWeight", 4), I = put("skinIndex", 4), U = put("uv", 2), F = put("aF", 4);
  sides.forEach((p, s) => { const b = s * n, m = new Float32Array(n * 3); for (let i = 0; i < E.f.length; i += 3) { const a = E.f[i], k = E.f[i + (s ? 2 : 1)], c = E.f[i + (s ? 1 : 2)], ux = p[k * 3] - p[a * 3], uy = p[k * 3 + 1] - p[a * 3 + 1], uz = p[k * 3 + 2] - p[a * 3 + 2], vx = p[c * 3] - p[a * 3], vy = p[c * 3 + 1] - p[a * 3 + 1], vz = p[c * 3 + 2] - p[a * 3 + 2], d = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; for (const v of [a, k, c]) for (let e = 0; e < 3; e++) m[v * 3 + e] += d[e]; idx.push(c0 + b + a, c0 + b + k, c0 + b + c); }
    for (let i = 0; i < n; i++) { const j = b + i, l = Math.hypot(m[i * 3], m[i * 3 + 1], m[i * 3 + 2]) || 1, d = [m[i * 3] / l + E.add[i * 3] * (s ? -1 : 1), m[i * 3 + 1] / l + E.add[i * 3 + 1], m[i * 3 + 2] / l + E.add[i * 3 + 2]], h = Math.hypot(...d) || 1; for (let e = 0; e < 3; e++) { P[j * 3 + e] = Q[j * 3 + e] = p[i * 3 + e]; N[j * 3 + e] = d[e] / h; } O[j] = 0.45 + 0.55 * E.ao[i]; W[j * 4] = 1; I[j * 4] = bone; U[j * 2] = U[j * 2 + 1] = 0.5; F[j * 4] = E.uv[i * 2]; F[j * 4 + 1] = E.uv[i * 2 + 1]; F[j * 4 + 2] = 2; } });
  const o = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g.attributes)) { const l = a.array.length, t = k === "skinIndex" ? new Uint16Array(l + more[k].length) : new Float32Array(l + more[k].length); t.set(a.array); t.set(more[k], l); o.setAttribute(k, new THREE.BufferAttribute(t, a.itemSize)); } const x = new Uint32Array(x0.length + idx.length); x.set(x0); x.set(idx, x0.length); o.setIndex(new THREE.BufferAttribute(x, 1)); return o;
}
const rest0 = () => new Promise<void>((ok) => setTimeout(ok));
/** `at`: where the cast's files are; `breathe`: lets the page draw between two steps (only of use where it runs on the page itself). */
export async function shapesOf(tier: Tier, id: string, at: string, breathe: () => Promise<void> = rest0): Promise<Shapes> {
  const pc = tier === "pc", look = PEOPLE[id], [net, sewn] = await Promise.all([Net.load(`${at}cast.bin`), look.wear.draped ? fetchDraped(`${at}${id}-wear.bin`) : null]), who = await net.person(`${at}${look.body ?? id}.bin`), I = net.info, J = who.marks.joints, HD = net.bone("head"), hj = J[HD], LF = features(look, who.man), k = who.tall / I.tall; await breathe();
  // ---- skin: the head, which has expressions, and the rest, which has none. Fine where one looks from near (the face; on computers the
  // arms too), the net's own faces elsewhere, on the same points, one row over the other so that no gap opens
  const P = net.part("skin", 1), P0 = net.part("skin", 0), p = net.put(P, who.p), n = normals(P.surf, p), n0 = P0.surf.n * 3, C: Part = { ...P0, q: P.q.slice(0, n0) as F32 }, armOf = (i: number) => { let a = 0; for (let j = 0; j < 4; j++) { const b = P.si[i * 4 + j]; if ((b > 6 && b < 10) || (b > 14 && b < 18) || b > 21) a += P.sw[i * 4 + j]; } return a; };
  const pic = sewn ? picture(look.wear.top, tier) : null, hung = sewn ? await drapedShape(sewn, pc, breathe, k, pic) : null, { made: worn, tailor } = dress(net, who, hung ? { ...look.wear, top: undefined, apron: undefined, over: undefined } : look.wear, tier, { p, n, part: P, arm: (i) => armOf(i) > 0.5 }, hung?.geo), covered = hung?.under(P), under = Array.from({ length: P.surf.n }, (_, i) => !!covered?.[i] || worn.hides(where([P.q[i * 3], P.q[i * 3 + 1], P.q[i * 3 + 2]], armOf(i)))); await breathe();
  const some = (Q: Part, test: (v: number) => boolean) => (f: number) => { for (let j = 0; j < 4; j++) if (test(Q.surf.f[f * 4 + j])) return true; return false; }, up = (v: number) => P.q[v * 3 + 1] > 1.405 && Math.abs(P.q[v * 3]) < 0.115, front = (v: number) => up(v) && P.q[v * 3 + 2] > 0.062 && P.q[v * 3 + 1] > 1.445 && P.q[v * 3 + 1] < 1.625, bare = (v: number) => !under[v], M = net.ownMorphs(P, who), M0 = { d: M.d.map((d) => d.subarray(0, n0) as F32), n: M.n.map((d) => d.subarray(0, n0) as F32) }, pick = (Q: Part, keep: (f: number) => boolean, mo?: { d: F32[]; n: F32[] }) => shapeOf(Q, p, n, keep, mo), first1 = (Q: Part, f: number, t: (v: number) => boolean) => t(Q.surf.f[f * 4]);
  const lost = who.gone ? net.put1(P, who.gone) : null, old = (Q: Part, f: number) => !!lost && lost[Q.surf.f[f * 4]] > 0.97 && lost[Q.surf.f[f * 4 + 1]] > 0.97 && lost[Q.surf.f[f * 4 + 2]] > 0.97 && lost[Q.surf.f[f * 4 + 3]] > 0.97; // (the net's own ears lie under theirs)
  const skin: THREE.BufferGeometry[] = [], head = pick(P, pc ? (f) => first1(P, f, up) && !old(P, f) : some(P, front), M); if (!pc) skin.push(pick(C, (f) => some(C, up)(f) && !old(C, f) && !(["0", "1", "2", "3"].every((j) => front(C.surf.f[f * 4 + +j]))), M0));
  const rest = (Q: Part, keep: (f: number) => boolean) => pick(Q, (f) => !first1(Q, f, up) && some(Q, bare)(f) && keep(f)); skin.push(pc ? rest(P, () => true) : rest(C, () => true)); /* (hands, too: they lie on the counter before you) */
  if (who.head) { const hands = new Set(I.bones.flatMap((b, i) => (/^(hand|thumb|index|middle|ring|pinky)_/.test(b) ? [i] : []))); for (const g of [head, ...skin]) onSheet(g, who.head, hands); if (who.ears && net.ears) skin.push(withEars(skin.pop()!, net.ears, who.ears, HD)); } const heads = pc ? [head] : [head, skin[0]]; await breathe();
  // ---- hair, lying on all that is under it; what it covers gets less light
  const made = growHair(net, P, who, p, n, look.hair, tailor.worn, tailor.garb, tier), edge = new Float32Array(net.n); for (const s of [0, 1]) I.lids.slice(0, 3).forEach((r, j) => r.forEach((v, i) => { edge[s ? net.other[v] : v] = (i < 7 || i > 22 ? [0.7, 1, 0.22 + 0.42 * Math.max(0, (LF.eyeline ?? 0) - 0.7)] : [0.10, 0.34, 0.05])[j]; })); const rim = net.put1(P, edge); for (const g of [head, ...skin]) { const h = heads.includes(g), q = g.getAttribute("aQ"), a = new Float32Array(q.count * 2); if (h) { const ids = new Map<string, number>(); for (let i = 0; i < P.surf.n; i++) ids.set(`${P.q[i * 3]},${P.q[i * 3 + 1]},${P.q[i * 3 + 2]}`, i); for (let i = 0; i < q.count; i++) { const v = ids.get(`${q.getX(i)},${q.getY(i)},${q.getZ(i)}`) ?? 0; a[i * 2] = made?.scalp[v] ?? 0; a[i * 2 + 1] = rim[v]; } } g.setAttribute("aH", new THREE.BufferAttribute(a, 2)); } await breathe();
  const hangs = { head: HD, chest: net.bone("spine_03"), neckY: J[net.bone("neck_01")][1] }, bands = look.hair.bands ? await (look.hair.seen ? reliefShapes : look.hair.curled ? curlShapes : bandShapes)(`${at}${id}-hair.bin`, tier, hangs) : null; if (bands && made) made.points.push(...bands.points); const loose = look.hair.hung && !bands ? await looseShapes(`${at}${id}-hair.bin`, who, look.hair, tier, hangs) : null; if (loose && made) made.points.push(...loose.points);
  if (made?.points.length) { const over = new Near(0.055).add(made.points, made.points); for (const g of [head, ...skin, worn.geo, ...(hung ? [hung.geo] : [])]) shadeUnder(over, g.getAttribute("position").array, g.getAttribute("normal").array, g.getAttribute("aO") as THREE.BufferAttribute, 0.055, (pc ? 0.24 : 0.5) * (look.hair.seen ? 0.17 : bands ? 0.32 : 1), bands ? 0.62 : 0.25); } await breathe();
  worn.glass?.translate(-hj[0], -hj[1], -hj[2]); const T = new Strips(); browsAndLashes(T, net, P, p, n, LF, who.man, pc, !!who.head); let beard: THREE.BufferGeometry | null = null, lash: THREE.BufferGeometry | null = null; if (LF.beard) { const B = new Tufts(); beards(B, P, p, n, LF, pc); beard = B.build(M, HD); } if (who.head) { const B = new Tufts(); lashes(B, net, P, p, LF, who.man, pc); lash = B.build(M, HD); }
  const front_ = new Float32Array(16).fill(0.06); if (hung) round(hung.geo, worn.hips, k); for (const g of [worn.geo, ...(hung ? [hung.geo] : []), ...skin]) forward(g, front_, k); for (let i = 1; i < 15; i++) front_[i] = Math.max(front_[i], (front_[i - 1] + front_[i + 1]) / 2);
  // (some metres away a phone draws them with a tenth of the triangles)
  if (!pc) { await breathe(); for (const g of [head, ...skin, worn.geo]) lists(g, 0.0008, 0.002); lists(hung?.geo, 0.0014, 0.003); await breathe(); lists(made?.geo, 0.0016, 0.0022); lists(loose?.shapes?.[0], 0.003, 0.005); }
  return { who, head, skin, clothes: worn.geo, draped: hung?.geo ?? null, hair: made?.geo.index?.count ? made.geo : null, loose: loose?.shapes ?? null, bands, band: bands?.tie ? bands.tie : loose?.tie ? { at: loose.tie, r: loose.tie.r } : made?.band ?? null, glass: worn.glass ?? null, brows: T.build(M, HD), beard, lashes: lash, hips: worn.hips, front: front_, pictures: worn.pictures, stitched: pic?.tex ?? null };
}
