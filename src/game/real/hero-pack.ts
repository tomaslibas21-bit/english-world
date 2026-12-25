// Reads the main characters' packed files (tools/real/hero_pack.py): points as small steps from one to the next, faces as how
// long ago each corner's point came in, low and high bytes apart, all of it gzipped.
import type { FaceMap } from "./hero-skin";
import { fetchFile } from "./line";
type N3 = [number, number, number];
export interface HeroInfo {
  /** what is where on the face (hero-skin.ts) */ face: FaceMap; bones: string[]; parents: number[]; joints: N3[]; morphs: Record<string, number>; parts: { jaw: N3 }; man: boolean; /** how high they stand on their soles (m) */ lift: number; hc: N3; belt: number; vpt: number; neck: N3; buttons?: number[][]; /** the lids' edges: points of the skin from the nose outwards */ rim?: Record<"l" | "r", { up: number[]; low: number[] }>;
  cloth: Record<string, { n: number; d: number }>; clips: Record<string, { n: number; sec: number; metres: number; on: { l: [number, number]; r: [number, number] } }>;
  eye: Record<"l" | "r", { c: N3; r: number }>; ears: Record<"l" | "r", { lo: N3; hi: N3 }>; head: { lo: N3; hi: N3 }; arrays: Record<string, unknown>;
}
const unzig = (v: number) => (v & 1 ? -((v + 1) >> 1) : v >> 1);
export class HeroPack {
  private constructor(readonly info: HeroInfo, private b: ArrayBuffer, private at: number) {}
  static async load(url: string) {
    const got = await fetchFile(url); if (!got.ok) throw new Error(url + " " + got.status); const r = url.endsWith(".json") ? new Response(Uint8Array.from(atob(((await got.json()) as { data: string }).data), (c) => c.charCodeAt(0))) : got, b = await new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(), n = new DataView(b).getUint32(0, true);
    return new HeroPack(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))) as HeroInfo, b, 4 + n);
  }
  has(name: string) { return name in this.info.arrays; }
  bytes(name: string): Uint8Array { const [o, n] = this.info.arrays[name] as [number, number]; return new Uint8Array(this.b, this.at + o, n); }
  signed(name: string): Int8Array { const [o, n] = this.info.arrays[name] as [number, number]; return new Int8Array(this.b, this.at + o, n); }
  private planes(name: string): Uint16Array { const [o, n] = this.info.arrays[name] as [number, number], a = new Uint8Array(this.b, this.at + o, n * 2), r = new Uint16Array(n); for (let i = 0; i < n; i++) r[i] = a[i] | (a[n + i] << 8); return r; }
  /** points of `k` numbers each */
  points(name: string, k = 3): Float32Array<ArrayBuffer> { const q = this.planes(name), n = q.length / k, [lo, st] = this.info.arrays[name + "_q"] as [number[], number[]], p = new Float32Array(n * k); for (let c = 0; c < k; c++) { let a = 0; for (let i = 0; i < n; i++) { a = (a + unzig(q[c * n + i])) & 65535; p[i * k + c] = lo[c] + a * st[c]; } } return p; }
  /** four corners a face; `over`: these faces are told as the difference from those */
  faces(name: string, over?: string): Uint32Array { const q = this.planes(name), base = over ? this.planes(over) : null, o = new Uint32Array(q.length); let hw = -1; for (let i = 0; i < q.length; i++) { const v = hw + 1 - (base ? base[i] + unzig(q[i]) : q[i]); o[i] = v; if (v > hw) hw = v; } return o; }
  /** faces of a small loose part */
  list(name: string): Uint32Array { const q = this.planes(name), o = new Uint32Array(q.length); let a = 0; for (let i = 0; i < q.length; i++) o[i] = a += unzig(q[i]); return o; }
  weights(name: string): Float32Array<ArrayBuffer> { const I = this.bytes(name + "_wi"), W = this.bytes(name + "_ww"), n = I.length / 3, k = this.info.bones.length, o = new Float32Array(n * k); for (let i = 0; i < n; i++) { const s = W[i] + W[n + i] + W[2 * n + i] || 1; for (let j = 0; j < 3; j++) o[i * k + I[j * n + i]] += W[j * n + i] / s; } return o; }
  morphs(n: number): { names: string[]; d: Float32Array[] } { const names = Object.keys(this.info.morphs); return { names, d: names.map((m) => { const di = this.planes(`m_${m}_i`), q = this.signed(`m_${m}`), s = this.info.morphs[m], o = new Float32Array(n * 3), c = di.length; let i = 0; for (let j = 0; j < c; j++) { i += di[j]; for (let a = 0; a < 3; a++) o[i * 3 + a] = q[a * c + j] * s; } return o; }) }; }
  /** a movement: turns (x, y, z, w of every bone, picture after picture) and the hips' moves (m) */
  clip(name: string) { const c = this.info.clips[name], n = c.n, Q = this.planes(name + "_q"), M = this.planes(name + "_m"), k = Q.length / 4 / n, q = new Float32Array(n * k * 4), m = new Float32Array(n * 3); for (let b = 0; b < k * 4; b++) { let a = 0; for (let i = 0; i < n; i++) q[i * k * 4 + b] = (a += unzig(Q[b * n + i])) / 8191; } for (let b = 0; b < 3; b++) { let a = 0; for (let i = 0; i < n; i++) m[i * 3 + b] = (a += unzig(M[b * n + i])) / 1e4; } return { ...c, q, m }; }
}
