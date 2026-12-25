// What the glass has to know about each pane (glass.ts draws it): worked out from the finished shapes, with the town's other shapes (shapes.ts).
import * as THREE from "three";
import type { View } from "../view";
import { PANES } from "./lists";
import { LOTS } from "./plan";

/** Tells every pane which house it belongs to (`lot`: its place in LOTS and one more, 0: none; glass.ts makes a room's number of it), where on it a point lies and how large it is (`win`: from its left, from its foot, width, height), and its own number, how many bars it has across, how far apart they are upwards, and twice their number (one more: a shop's) (`bar`), and what roof, awning or balcony is over the pavement before it (`roof`: how high, how far out). */
export function dressWindows(g: THREE.Object3D, view: View) {
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m.material as THREE.Material).name !== "glass") return;
    const p = m.geometry.getAttribute("position"), n = m.geometry.getAttribute("normal"), ix = m.geometry.index!, N = p.count, lot = new Float32Array(N), win = new Float32Array(N * 4), bar = new Float32Array(N * 4), roof = new Float32Array(N * 2), up = Int32Array.from({ length: N }, (_, i) => i), top = (i: number): number => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < ix.count; i += 3) { const a = top(ix.getX(i)); up[top(ix.getX(i + 1))] = a; up[top(ix.getX(i + 2))] = a; } // (points that hang together are one pane)
    const panes = new Map<number, number[]>(); for (let i = 0; i < N; i++) { const t = top(i); (panes.get(t) ?? panes.set(t, []).get(t)!).push(i); }
    for (const is of panes.values()) { const nx = n.getX(is[0]), nz = n.getZ(is[0]), l = Math.hypot(nx, nz) || 1, tx = nz / l, tz = -nx / l, u = is.map((i) => p.getX(i) * tx + p.getZ(i) * tz), y = is.map((i) => p.getY(i)), u0 = Math.min(...u), y0 = Math.min(...y), W = Math.max(...u) - u0, H = Math.max(...y) - y0, mid = u0 + W / 2, off = p.getX(is[0]) * nx + p.getZ(is[0]) * nz, cx = tx * mid + (nx / l) * off, cz = tz * mid + (nz / l) * off;
      const x = cx - (nx / l) * 0.4, z = cz - (nz / l) * 0.4, h = 1 + LOTS.findIndex((b) => Math.abs(x - b.x) < b.w / 2 + 0.05 && Math.abs(z - b.z) < b.d / 2 + 0.05), w = PANES.find((q) => Math.abs(q.p[0] - cx) < 0.08 && Math.abs(q.p[2] - cz) < 0.08 && Math.abs(q.p[1] - y0) < 0.08), id = Math.abs(Math.sin(cx * 12.99 + cz * 78.23 + y0 * 37.7) * 437.58) % 1;
      const y1 = y0 + H * 0.6; let ry = 0, ro = 0; for (const o of [0.35, 0.8, 1.3, 2.0, 3.0, 4.4, 6, 8]) { const a = cx + (nx / l) * o, c = cz + (nz / l) * o, k = view.way([a, y1, c], [a, y1 + 9, c]); if (k > 0.999) { if (ry) break; continue; } if (!ry) { if (o > 2.5) break; ry = y1 + k * 9; } ro = o + 0.25; }
      if (!ry) for (const s of [-0.9, 0.9]) { const a = cx + (nx / l) * 4.2 + tx * s, c = cz + (nz / l) * 4.2 + tz * s, k = view.way([a, y1, c], [a, y1 + 3, c]), k2 = view.way([cx + (nx / l) * 1.3 + tx * s, y1, cz + (nz / l) * 1.3 + tz * s], [cx + (nx / l) * 1.3 + tx * s, y1 + 3, cz + (nz / l) * 1.3 + tz * s]); if (k < 0.999 && k2 < 0.999) { ry = y1 + k2 * 3; ro = 4.65; } } // (the pane at the end of a platform's roof)
      is.forEach((i, j) => { roof.set([ry, ro], i * 2); lot[i] = h; win.set([u[j] - u0, y[j] - y0, W, H], i * 4); bar.set([id, w?.mx ?? 0, w ? (w.top - 0.07) / w.my : 0, (w?.my ?? 0) * 2 + (w?.shop ? 1 : 0)], i * 4); }); }
    m.geometry.setAttribute("lot", new THREE.BufferAttribute(lot, 1)); m.geometry.setAttribute("win", new THREE.BufferAttribute(win, 4)); m.geometry.setAttribute("bar", new THREE.BufferAttribute(bar, 4)); m.geometry.setAttribute("roof", new THREE.BufferAttribute(roof, 2)); });
}
