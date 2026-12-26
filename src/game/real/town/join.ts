// Computers: the five parts of town have their light on one large picture (lightsheet.ts), so a material is drawn once for the whole town, not once for each part of it. A full street took 220 drawings before, now 87, and
// the most of what they cost was the change from one material to the next.
import * as THREE from "three";
import type { Squares } from "../squares";
import { ZONES } from "./ground";
import type { Lump } from "./shapes";

/** How the parts' pictures lie on the large one: so many beside each other, in so many rows; part `i` of ZONES. */
export const SHEET = { across: 2, down: Math.ceil(ZONES.length / 2), at: (i: number): [number, number] => [i % 2, Math.floor(i / 2)] };
type List = Lump["at"][number];

/** (What a shape without this list has there: nothing, and a one at the end of four.) */
const last = (a: THREE.TypedArray, half: boolean) => (half ? 0x3c00 : a instanceof Uint16Array ? 65535 : a instanceof Int16Array ? 32767 : a instanceof Uint8Array ? 255 : a instanceof Int8Array ? 127 : 1);
/** Each shape's places in the light, moved to where its part lies on the large picture. */
function moved(l: Lump) {
  const u = l.at.find((q) => q[0] === "uv1"); if (!u) return; const [cx, cy] = SHEET.at(ZONES.indexOf(l.z as (typeof ZONES)[number])), a = u[1], one = u[3] ? 65535 : 1, f = u[3] ? Math.round : (x: number) => x;
  for (let i = 0; i < a.length; i += 2) { a[i] = f((a[i] + cx * one) / SHEET.across); a[i + 1] = f((a[i + 1] + cy * one) / SHEET.down); }
}
export function* joined(all: Lump[]): Generator<void, Lump[]> {
  const by = new Map<string, Lump[]>(), out: Lump[] = [];
  for (const l of all) { moved(l); /* (panes one looks through are drawn from the back to the front, each part by itself) */ const alone = !l.sq || l.sq.parts || l.lists || l.mat === "glass" || l.mat === "pane", k = alone ? "" : [l.name, l.mat, l.cast, l.fine, l.sq!.steps.length].join("|"); if (!k) out.push(l); else (by.get(k) ?? by.set(k, []).get(k)!).push(l); } yield;
  for (const L of by.values()) {
    const kinds = new Map<string, List>(); let fits = L.length > 1; for (const l of L) for (const q of l.at) { const p = kinds.get(q[0]); if (!p) kinds.set(q[0], q); else if (p[1].constructor !== q[1].constructor || p[2] !== q[2] || p[3] !== q[3] || p[4] !== q[4]) fits = false; }
    if (!fits) { out.push(...L); continue; }
    const many = L.map((l) => { const p = l.at.find((q) => q[0] === "position")!; return p[1].length / p[2]; }), nv = many.reduce((a, b) => a + b, 0), x = new (nv > 65535 ? Uint32Array : Uint16Array)(L.reduce((a, l) => a + l.x.length, 0)), at: List[] = [];
    for (const [k, [, a, n, unit, half]] of kinds) { const A = new (a.constructor as new (n: number) => THREE.TypedArray)(nv * n); let v = 0; L.forEach((l, i) => { const q = l.at.find((p) => p[0] === k); if (q) A.set(q[1] as never, v * n); else if (n === 4) for (let j = v * 4 + 3; j < (v + many[i]) * 4; j += 4) A[j] = last(A, half); v += many[i]; }); at.push([k, A, n, unit, half]); yield; }
    const parts: NonNullable<Squares["parts"]> = []; let v = 0, w = 0; L.forEach((l, i) => { const X = l.x; for (let j = 0; j < X.length; j++) x[w + j] = X[j] + v; const S = l.sq!; for (let j = 0; j < S.at.length; j += 2) S.at[j] += w; parts.push({ S, ball: l.ball }); v += many[i]; w += X.length; }); yield;
    const lo = [0, 1, 2].map((c) => Math.min(...L.map((l) => l.ball[c] - l.ball[3]))), hi = [0, 1, 2].map((c) => Math.max(...L.map((l) => l.ball[c] + l.ball[3]))), c = lo.map((q, i) => (q + hi[i]) / 2), r = Math.max(...L.map((l) => Math.hypot(l.ball[0] - c[0], l.ball[1] - c[1], l.ball[2] - c[2]) + l.ball[3]));
    out.push({ ...L[0], z: "all", at, x, range: [0, Infinity], ball: [c[0], c[1], c[2], r], sq: { box: new Float32Array(0), at: new Uint32Array(0), steps: [], end: Infinity, k: new Uint8Array(0), parts } });
  }
  for (const l of out) l.z = "all"; return out;
}
