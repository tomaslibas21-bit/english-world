// Loose things for the small games, made of the same pieces and surfaces as the rooms (kit.ts), but each on its own, so that
// hands can take them. They carry no light map: an even light like that of the place where they stand is put in its stead.
import * as THREE from "three";
import { Kit, type RGB, type V3 } from "../kit";
import { looseMaterial, materials, paneMaterial, surfacesFor, type Look } from "../materials";
import type { RoomStage } from "../rooms/room";
import type { Draw } from "../rooms/set";
import { paintSurfaces } from "../surfaces";

export class Things {
  private mats: (n: string) => THREE.Material; private pane: THREE.Material; private shine: THREE.Material; private light: THREE.DataTexture; private made: THREE.Object3D[] = []; private sheet?: THREE.CanvasTexture; private own: Record<string, { map: THREE.Texture; normal: THREE.Texture }> = {}; private row = { x: 4, y: 4, h: 0 }; private g?: CanvasRenderingContext2D; private pc: boolean;
  /** `light`: how bright it is there (linear, as light on white), `names`: surfaces the room itself does not have */
  constructor(r: THREE.WebGLRenderer, private room: RoomStage, light: RGB = [0.5, 0.47, 0.42], names: string[] = [], private size = 1024, /** from where the windows' light comes (rad, 0: +z) */ private from = 0) {
    const L = room.look, pc = (this.pc = L.tier === "pc"), k = L.lightScale, W = 16, H = 16, d = new Uint8Array(4 * W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const y = ((j + 0.5) / H - 0.5) / 0.47, q = ((i + 0.5) / W - 0.5) / 0.47, f = 0.74 + 0.42 * Math.max(0, y) - 0.40 * Math.max(0, -y) + 0.26 * q; for (let c = 0; c < 4; c++) d[(j * W + i) * 4 + c] = c === 3 ? 255 : Math.round(255 * Math.min(1, Math.sqrt(Math.max(0.02, light[c] * f) / k))); } this.light = new THREE.DataTexture(d, W, H); this.light.channel = 1; this.light.magFilter = this.light.minFilter = THREE.LinearFilter; this.light.needsUpdate = true;
    const more = surfacesFor(names).filter((n) => !(n in L.surfaces)); if (more.length) this.own = paintSurfaces(r, pc ? 512 : 256, more) as typeof this.own;
    const c = document.createElement("canvas"); c.width = c.height = pc ? size : size / 2; this.g = c.getContext("2d")!; this.sheet = new THREE.CanvasTexture(c); this.sheet.colorSpace = THREE.SRGBColorSpace; this.sheet.anisotropy = 8;
    const look: Look = { ...L, surfaces: { ...L.surfaces, ...this.own } as Look["surfaces"], lightMap: this.light, sheets: { ...L.sheets, pic: this.sheet } }, m = materials(look); this.pane = paneMaterial(look); // (what one sees in thin glass: only its reflections, over the pane)
    this.shine = looseMaterial(look, { color: "#000000", roughness: 0.06, envMapIntensity: 1.5, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }, undefined, "shine"); this.mats = (n) => (n === "pane" ? this.pane : n === "shine" ? this.shine : m(n));
  }
  /** A picture for the material `pic` (as RoomSet.pic). */
  pic(w: number, h: number, draw: Draw, px = 1500): [number, number, number, number] {
    const S = this.size, q = this.row, W = Math.round(w * px), H = Math.round(h * px), k = this.pc ? 1 : 0.5, g = this.g!; if (q.x + W + 4 > S) { q.x = 4; q.y += q.h + 4; q.h = 0; } if (q.y + H + 4 > S) throw new Error("the sheet of pictures is full"); g.save(); g.setTransform(k, 0, 0, k, q.x * k, q.y * k); g.beginPath(); g.rect(-2, -2, W + 4, H + 4); g.clip(); draw(g, W, H); g.restore(); this.sheet!.needsUpdate = true;
    const o: [number, number, number, number] = [(q.x + 0.5) / S, 1 - (q.y + H - 0.5) / S, (q.x + W - 0.5) / S, 1 - (q.y + 0.5) / S]; q.x += W + 4; q.h = Math.max(q.h, H); return o;
  }
  /** One thing, standing where the pieces are put (as a rule at 0, 0, 0). */
  make(name: string, build: (k: Kit) => void, /** how much darker its foot is */ low = 0.45, /** seen from near: on phones too as round as on a computer */ whole = false): THREE.Group {
    const k = new Kit(); build(k); k.pack(256); const g = new THREE.Group(); g.name = name; g.add(...k.build(this.mats, 256, 0, !this.pc, !this.pc && !whole).children); g.traverse((o) => { o.matrixAutoUpdate = true; const q = (o as THREE.Mesh).geometry; if (!q) return;
      // (the light on each side of it, by where that side looks; near the table it is darker)
      const n = q.getAttribute("normal"), u = q.getAttribute("uv1"), p = q.getAttribute("position"), c = q.getAttribute("color"); for (let i = 0; i < n.count; i++) { u.setXY(i, (n.getX(i) * Math.sin(this.from) + n.getZ(i) * Math.cos(this.from)) * 0.47 + 0.5, n.getY(i) * 0.47 + 0.5); const s = low ? 1 - low * (1 - Math.max(0, n.getY(i))) * Math.max(0, 1 - p.getY(i) / 0.03) ** 2 : 1; if (s < 1) c.setXYZ(i, c.getX(i) * s, c.getY(i) * s, c.getZ(i) * s); } }); this.made.push(g); return g;
  }
  dispose() { this.shine.dispose(); for (const g of this.made) g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); this.light.dispose(); this.sheet?.dispose(); for (const t of Object.values(this.own)) { t.map.dispose(); t.normal.dispose(); } }
}
export type { Kit, RGB, V3 };
