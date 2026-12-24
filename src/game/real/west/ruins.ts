// The Maya ruins on the rocky point by the sea: the castillo with its stairs and temple (castillo.ts), the point itself (point.ts), the
// walled lawn and what stands on it (site.ts), the iguanas (iguana.ts). How stones are laid: stone.ts; what is carved into them: carving.ts.
import * as THREE from "three";
import { rng, type Kit } from "../kit";
import { looseMaterial, type Look } from "../materials";
import { makeSigns } from "../town/signs";
import { buildCastillo } from "./castillo";
import { buildEnds } from "./ends";
import { makeIguanas, type Spot } from "./iguana";
import { RU, base } from "./plan";
import { buildPoint, washes } from "./point";
import { BOARDS, buildSite } from "./site";
import type { Life, WestHost } from "./west";
/** Everything that stands still (it has a place in the light map), in steps. */
export function* buildRuins(k: Kit): Generator<void> { const at = (fn: () => void) => k.at(RU.x, base(RU.x, RU.z + 8), RU.z, 0, fn); BOARDS.length = 0; at(() => buildCastillo(k)); yield; at(() => buildPoint(k)); yield; at(() => buildSite(k)); yield; buildEnds(k); }
/** Where the iguanas lie, in the ruins' own metres: Pepe on his stone, one on the kerb, one on the platform (as the game has them), one high on the first terrace, one on the old wall by the sea. (`rot`: 0 looks to +x) */
const LIE: [number, number, number, number, number, number, number][] = [[RU.rock.x + 0.05, 0.6, RU.rock.z, 0.5, 1.3, 0, 0], [5.4, 0.41, RU.n - 0.3, Math.PI, 1.05, 1.2, 1], [RU.platform.x - 1.6, RU.platform.h, RU.platform.z - 1.7, 2.2, 0.95, 0, 2], [4.3, 3.1, 1.1, 0.1, 1.1, 1.0, 0], [-4.6, 1.2, 3.0, 2.4, 1.0, 0, 1]];
/** Iguanas, boards, the painter's canvas, foam: what moves or is drawn its own way. */
export async function ruinsLife(h: WestHost, look: Look, k: Kit): Promise<Life> {
  const group = new THREE.Group(), y0 = base(RU.x, RU.z + 8), pc = h.tier === "pc"; group.add(washes(h.tier, look.time, h.sky), makeSigns(h.tier, BOARDS, pc ? 1024 : 512), canvas(pc));
  const on = (x: number, z: number, most: number) => { let y = -9; for (const p of k.pieces) for (let i = 0; i < p.pos.length; i += 3) if (Math.hypot(p.pos[i] - x, p.pos[i + 2] - z) < 0.16 && p.pos[i + 1] < most + 0.35) y = Math.max(y, p.pos[i + 1]); return y; };
  const spots: Spot[] = LIE.map(([x, y, z, rot, size, roam, tint]) => { const X = RU.x + x, Z = RU.z + z, top = on(X, Z, y0 + y); return { x: X, z: Z, y: (top > y0 + y - 0.3 ? top : y0 + y) - 0.015, h: Math.atan2(Math.cos(rot), Math.sin(rot)), size, roam: roam || undefined, tint }; });
  const pets = await makeIguanas(`${h.at}life${pc ? "" : "-s"}.bin`, h.tier, look.field, spots).catch((e) => { console.warn("iguanas", e); return null; }); if (pets) group.add(pets.group);
  return { group, shade: pets?.shade, update(dt, cam, me) { if (Math.hypot(me.x - RU.x, me.z - RU.z) < 60) pets?.update(dt, cam, me); }, dispose() { pets?.dispose(); } };
}
/** What the painter has on her easel: the temple before the sea, in quick strokes. */
function canvas(pc: boolean): THREE.Mesh {
  const W = pc ? 512 : 256, H = Math.round(W * 0.77), c = document.createElement("canvas"); c.width = W; c.height = H; const x = c.getContext("2d")!, r = rng(99), S = W / 512, dab = (a: number, b: number, l: number, t: number, w: number, col: [number, number, number], v = 24) => { const q = (r() - 0.5) * v; x.strokeStyle = `rgba(${col.map((n) => Math.round(Math.max(0, Math.min(255, n + q + (r() - 0.5) * 12)))).join()},.85)`; x.lineWidth = w * S; x.lineCap = "round"; x.beginPath(); x.moveTo(a * S, b * S); x.quadraticCurveTo((a + Math.cos(t) * l * 0.5) * S, (b + Math.sin(t) * l * 0.5 + (r() - 0.5) * 5) * S, (a + Math.cos(t) * l) * S, (b + Math.sin(t) * l) * S); x.stroke(); };
  x.fillStyle = "#efe7d4"; x.fillRect(0, 0, W, H); for (let i = 0; i < 260; i++) { const b = r() * 190, k = b / 190; dab(r() * 512 - 20, b, 50 + r() * 60, (r() - 0.5) * 0.3, 11, [120 + 95 * k, 176 + 40 * k, 214 + 6 * k]); } for (let i = 0; i < 46; i++) dab(90 + r() * 380, 40 + r() * 80, 26 + r() * 40, (r() - 0.5) * 0.5, 13, [246, 240, 226]); for (let i = 0; i < 150; i++) dab(r() * 512 - 20, 186 + r() * 58, 36 + r() * 60, (r() - 0.5) * 0.06, 7, [58 + r() * 50, 162 + r() * 30, 172]); for (let i = 0; i < 260; i++) dab(r() * 512, 262 + r() * 140, 12 + r() * 34, -1.2 + r() * 0.8, 9, [104 + r() * 50, 138 + r() * 26, 66]);
  const tier = (a: number, b: number, t: number, u: number, col: [number, number, number]) => { for (let i = 0; i < (b - a) * (u - t) / 90; i++) dab(a + r() * (b - a - 12), t + r() * (u - t), 10 + r() * 10, (r() - 0.5) * 0.3, 8, col, 34); }; tier(96, 416, 238, 290, [206, 186, 146]); tier(134, 378, 196, 238, [214, 194, 152]); tier(170, 342, 160, 196, [220, 200, 158]); tier(204, 308, 84, 160, [222, 200, 156]); for (let i = 0; i < 26; i++) dab(206 + r() * 94, 92 + r() * 12, 8, 0, 7, [186, 84, 58]); for (const q of [222, 250, 278]) for (let i = 0; i < 8; i++) dab(q + r() * 8, 118 + r() * 30, 8, 1.57, 7, [66, 54, 46]); for (let i = 0; i < 60; i++) dab(236 + r() * 34, 160 + r() * 130, 14, 0, 6, [236, 220, 184]); for (let i = 0; i < 26; i++) dab(118 + r() * 16, 110 + i * 7, 9, 1.5, 6, [120, 96, 70]); for (let i = 0; i < 40; i++) dab(124, 104, 50 + r() * 26, r() * 6.28, 5, [70 + r() * 40, 116, 56]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.BoxGeometry(0.78, 0.6, 0.022).toNonIndexed(), uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) if (Math.floor(i / 6) !== 4) uv.setXY(i, 0.01, 0.99); const o = new THREE.Mesh(g, looseMaterial({ tier: pc ? "pc" : "phone" }, { map: t, roughness: 0.75, envMapIntensity: 0.8 })); o.position.set(RU.x + RU.easel.x, base(RU.x, RU.z + 8) + 1.245, RU.z + RU.easel.z + 0.318); o.rotation.x = -0.1; o.castShadow = o.receiveShadow = true; o.name = "real-w-canvas"; return o;
}
