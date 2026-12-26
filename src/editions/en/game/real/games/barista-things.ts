// What stands on the counter of Café La Ceiba during a shift: the tray with its handles, cups of five kinds, what is poured
// into them and from what, ice, pastries, a paper bag, the little screen of the till. The words on them are the game's own.
import { anew } from "@/game/real/thrift";
import * as THREE from "three";
import { hex, mul, type RGB } from "@/game/real/rooms/set";
import { looseMaterial, type Tier } from "@/game/real/materials";
import { curve, disc, rod, soft, vessel } from "@/game/real/rooms/shapes";
import { BRASS } from "@/game/real/rooms/furniture";
import { random } from "@/game/real/person";
import { V3 } from "@/game/real/cars/puppet";
import type { Handle } from "@/game/real/games/hands";
import type { Things, Kit, V3 as P3 } from "@/game/real/games/things";

const STONE = hex("#ddd2c0"), SAGE = hex("#a7b596"), CLAY = hex("#8f4a2c"), OAK: RGB = [0.56, 0.36, 0.19], STEEL: RGB = [0.70, 0.70, 0.71], KRAFT = hex("#c79a68"), INK = hex("#2b2622"), PELTRE = hex("#1d4d73");
export type Kind = "cup" | "clay" | "glass" | "paper" | "clear";
type Prof = [number, number][];
/** The inside of each cup: its shape, how high it is filled, where a hand closes round it, and whether one sees through it. */
export const CUPS: Record<Kind, { prof: Prof; wall: number; full: number; hold: [y: number, r: number, slant?: number]; clear?: boolean; h: number }> = {
  cup: { prof: [[0.030, 0], [0.033, 0.006], [0.047, 0.024], [0.054, 0.048], [0.0565, 0.066]], wall: 0.004, full: 0.0595, hold: [0.052, 0.0535, 0.3], h: 0.066 },
  clay: { prof: [[0.030, 0], [0.046, 0.020], [0.052, 0.046], [0.0425, 0.074], [0.0445, 0.094]], wall: 0.0045, full: 0.080, hold: [0.045, 0.053], h: 0.094 },
  glass: { prof: [[0.030, 0], [0.031, 0.010], [0.0355, 0.090], [0.0385, 0.148]], wall: 0.0028, full: 0.128, hold: [0.070, 0.0345], clear: true, h: 0.148 },
  paper: { prof: [[0.0295, 0], [0.0300, 0.004], [0.0425, 0.112]], wall: 0.0015, full: 0.100, hold: [0.058, 0.0375], h: 0.112 },
  clear: { prof: [[0.0300, 0], [0.0310, 0.006], [0.0455, 0.128]], wall: 0.0015, full: 0.112, hold: [0.060, 0.0382], clear: true, h: 0.128 },
};
export const SIZE: Record<string, number> = { small: 0.88, medium: 1, large: 1.14 };
const at = (p: Prof, h: number) => { for (let i = 1; i < p.length; i++) if (h <= p[i][1]) { const [r0, h0] = p[i - 1], [r1, h1] = p[i]; return r0 + ((r1 - r0) * (h - h0)) / Math.max(1e-6, h1 - h0); } return p[p.length - 1][0]; };
/** a round thing held upright in a fist: from the right by the right hand, from the left by the left */
export const round = (s: 0 | 1, y: number, r: number, slant = 0.05): Handle => ({ p: V3(0, y, 0), up: V3(0, 1, 0), palm: V3(s ? 1 : -1, 0, 0.35).normalize(), r, deep: 0.98, slant, off: 0.008, fat: 0.006 });

// ---- the drinks: what one sees from above
const BREW: Record<string, string> = { latte: "#3a1d10", cappuccino: "#3a1d10", americano: "#23100a", mocha: "#3b1d12", chocolate: "#5b2f1c", cafe_de_olla: "#3a170b", horchata: "#efe3cb" }, WITH: Record<string, string> = { latte: "#cfa67a", cappuccino: "#d4b18a", americano: "#a87850", mocha: "#a06c49", chocolate: "#6f3d26", cafe_de_olla: "#97623c", horchata: "#f1e7d3" }, FOAM: Record<string, string> = { whole: "#fbf1df", lactose_free: "#fbf3e4", oat: "#f7e9cd", almond: "#f8ecd4" };
/** `milk`: undefined or "none": as brewed. `part`: only what is mixed ("base"), only the picture of foam on it, the rest clear ("art"). */
export function drinkTop(drink: string, milk: string | undefined, cold: boolean, size = 256, part: "all" | "base" | "art" = "all"): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = size; const x = c.getContext("2d")!, R = random(drink.length * 7 + (milk?.length ?? 0)); x.scale(size / 256, size / 256); x.translate(128, 128); const m = milk && milk !== "none" ? milk : null, foam = FOAM[m ?? "whole"], base = m ? WITH[drink] : BREW[drink] ?? BREW.latte, full = (f: string | CanvasGradient) => { x.fillStyle = f; x.beginPath(); x.arc(0, 0, 130, 0, 7); x.fill(); };
  const art = part !== "base", plain = part !== "art"; if (plain) full(base); const ring = x.createRadialGradient(0, 0, 88, 0, 0, 128), dark = drink === "horchata" ? "rgba(190,165,125,.35)" : m ? "rgba(128,70,30,.42)" /* (milk in it: only a brown rim) */ : "rgba(70,30,12,.55)"; ring.addColorStop(0, "rgba(0,0,0,0)"); ring.addColorStop(0.75, dark); ring.addColorStop(1, dark); if (plain) full(ring);
  const blot = (n: number, col: string, a: number, r0: number, r1: number, out = 122) => { for (let i = 0; i < n; i++) { const g = R() * 6.28, d = Math.sqrt(R()) * out, r = r0 + R() * (r1 - r0); x.globalAlpha = a * (0.4 + 0.6 * R()); x.fillStyle = col; x.beginPath(); x.ellipse(Math.cos(g) * d, Math.sin(g) * d, r, r * (0.6 + R() * 0.4), R() * 3, 0, 7); x.fill(); } x.globalAlpha = 1; };
  if (part !== "all" && hasArt(drink, milk, cold) && !art) { blot(30, foam, 0.13, 6, 24, 116); return c; } if (!plain && !hasArt(drink, milk, cold)) return c;
  if (cold) { blot(26, m ? foam : "#7a4a2c", 0.16, 14, 40); blot(40, "#fff6e6", 0.18, 1, 3); if (drink === "horchata") blot(150, "#9a5a2a", 0.6, 0.6, 1.8); }
  else if (drink === "latte" && m) { // a leaf, as it comes out of the jug
    x.fillStyle = foam; x.strokeStyle = foam; x.lineCap = "round"; x.rotate(0.5); for (let i = 0; i < 7; i++) { const y = 62 - i * 20, w = 64 * Math.sin(0.55 + i * 0.36); x.lineWidth = 13.5 - i * 0.6; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, y + 6); x.bezierCurveTo(s * w * 0.5, y + 12, s * w * 1.05, y - 4, s * w * 0.92, y - 26); x.stroke(); } } x.beginPath(); x.moveTo(0, -84); x.bezierCurveTo(-30, -112, -32, -70, 0, -54); x.bezierCurveTo(32, -70, 30, -112, 0, -84); x.fill(); x.strokeStyle = base; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 84); x.lineTo(0, -92); x.stroke(); }
  else if (drink === "cappuccino" && m) { const g = x.createRadialGradient(-8, 6, 20, 0, 0, 104); g.addColorStop(0, foam); g.addColorStop(0.78, foam); g.addColorStop(1, "rgba(240,220,190,0)"); full(g); blot(420, "#5a2d14", 0.5, 0.5, 1.7, 78); blot(60, "#fffaf0", 0.5, 1, 4, 96); }
  else if (drink === "mocha" && m) { const g = x.createRadialGradient(0, 0, 10, 0, 0, 92); g.addColorStop(0, foam); g.addColorStop(0.7, foam); g.addColorStop(1, "rgba(240,220,190,0)"); full(g); x.strokeStyle = "#3a1a0e"; x.lineWidth = 6; x.lineCap = "round"; x.beginPath(); for (let i = 0; i < 9; i++) x.lineTo(i % 2 ? 62 : -62, -64 + i * 16); x.stroke(); }
  else if (drink === "chocolate") { blot(50, "#a8714c", 0.3, 5, 16, 100); blot(70, "#d9b18a", 0.45, 1, 4, 116); blot(120, "#8a4a22", 0.55, 0.6, 1.6, 90); }
  else { blot(34, m ? foam : "#a8683a", m ? 0.2 : 0.26, 6, 26, 116); blot(60, "#c98a54", 0.35, 0.8, 3.2, 124); if (drink === "horchata") blot(170, "#9a5a2a", 0.6, 0.6, 1.9); }
  return c;
}
/** hot milk drinks have a picture on top; the others are only mixed */
export const hasArt = (drink: string, milk: string | undefined, cold: boolean) => !cold && !!milk && milk !== "none" && (drink === "latte" || drink === "cappuccino" || drink === "mocha");
/** How full a cup is before the milk comes: so much is left that it rises by two or three centimetres. */
export const brewed = (kind: Kind) => { const C = CUPS[kind]; return 1 - (kind === "cup" ? 0.027 : 0.030) / (C.full - C.wall); };
export const drinkColor = (drink: string, milk: string | undefined) => new THREE.Color(milk && milk !== "none" ? WITH[drink] : BREW[drink] ?? BREW.latte);

/** Milk and coffee that have not mixed yet, as one sees it through a glass: light below, darker above, a few veils. */
let veil: THREE.CanvasTexture | null = null; const layers = () => { if (veil) return veil; const c = document.createElement("canvas"); c.width = 128; c.height = 128; const x = c.getContext("2d")!, g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "#8f8078"); g.addColorStop(0.35, "#bfb4ac"); g.addColorStop(0.75, "#f4eee8"); g.addColorStop(1, "#ffffff"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const R = random(9); for (let i = 0; i < 34; i++) { x.strokeStyle = i % 2 ? "rgba(255,250,242,.16)" : "rgba(70,40,24,.13)"; x.lineWidth = 2 + R() * 7; x.beginPath(); const a = R() * 128, y = 20 + R() * 70; x.moveTo(a, y); x.bezierCurveTo(a + 10 - R() * 20, y + 14, a + 20 - R() * 40, y + 26, a + 8 - R() * 16, y + 44); x.stroke(); } veil = new THREE.CanvasTexture(c); veil.colorSpace = THREE.SRGBColorSpace; veil.wrapS = THREE.RepeatWrapping; anew(() => (veil = null)); return veil; };

/** What is in a cup: a surface that rises, and, where one sees through the side, the drink itself. */
export class Drink {
  readonly group = new THREE.Group(); level = 0; private top: THREE.Mesh; private body: THREE.Mesh; private next: THREE.Mesh; private art: THREE.Mesh; private r = 0.05; private tex3: THREE.CanvasTexture | null = null; private tex: THREE.CanvasTexture | null = null; private tex2: THREE.CanvasTexture | null = null; private mix = 1; kind: Kind = "cup"; color = new THREE.Color("#3a1d10"); private aim = new THREE.Color("#3a1d10");
  constructor(private tier: Tier) {
    const m = (key: string, more: THREE.MeshPhysicalMaterialParameters = {}) => looseMaterial({ tier }, { roughness: 0.22, envMapIntensity: 0.9, ...more }, undefined, "drink" + key), G = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2); this.top = new THREE.Mesh(G, m("")); this.next = new THREE.Mesh(G, m("2", { transparent: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })); this.next.visible = false; this.art = new THREE.Mesh(G, m("3", { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); this.art.visible = false; this.art.renderOrder = 1;
    this.body = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28, 6, true), m("side", { roughness: 0.12, map: layers() })); for (const o of [this.top, this.next, this.body, this.art]) { o.receiveShadow = true; o.name = "drink"; this.group.add(o); }
  }
  /** how high the drink stands (from the cup's foot) */ get y() { return this.top.position.y; }
  /** Another drink in it; it changes over with `turn`, and its picture grows from the middle. */
  look(drink: string, milk: string | undefined, cold: boolean, at0 = 0) {
    const size = this.tier === "pc" ? 384 : 192, t = new THREE.CanvasTexture(drinkTop(drink, milk, cold, size, "base")); { this.tex3?.dispose(); this.tex3 = null; this.art.visible = false; this.grown = hasArt(drink, milk, cold); if (this.grown) { const a = (this.tex3 = new THREE.CanvasTexture(drinkTop(drink, milk, cold, size, "art"))), M = this.art.material as THREE.MeshStandardMaterial; a.colorSpace = THREE.SRGBColorSpace; a.anisotropy = 8; M.map = a; M.needsUpdate = true; } } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const T = this.top.material as THREE.MeshStandardMaterial, N = this.next.material as THREE.MeshStandardMaterial; this.color.lerp(this.aim, this.mix); this.aim.copy(drinkColor(drink, milk));
    if (!this.tex || this.level < 0.02) { this.tex?.dispose(); this.tex = t; T.map = t; T.needsUpdate = true; this.mix = 1; this.color.copy(this.aim); this.next.visible = false; this.grow(1); } else { if (this.tex2) { this.tex.dispose(); this.tex = this.tex2; T.map = this.tex; T.needsUpdate = true; } this.tex2 = t; N.map = t; N.needsUpdate = true; N.opacity = 0; this.next.visible = true; this.mix = at0; this.grow(at0); }
  }
  private grown = false; private big = 1;
  /** `k`: how far the milk is in: first it goes under, then the white comes up in the middle and spreads */
  turn(k: number) { this.mix = Math.max(this.mix, Math.min(1, k * 3)); /* (the colour is through in some 0.45 s) */ (this.next.material as THREE.MeshStandardMaterial).opacity = this.mix; this.grow(k); }
  private grow(k: number) { const u = Math.min(1, Math.max(0, (k - 0.30) / 0.70)); this.big = 0.10 + 0.90 * u ** 0.8; this.art.visible = this.grown && u > 0; (this.art.material as THREE.MeshStandardMaterial).opacity = Math.min(1, u * 9); this.art.rotation.y = (1 - u) * 0.5 * Math.sin(u * 15); this.art.scale.set(this.r * this.big, 1, this.r * this.big); }
  set(kind: Kind, level: number) {
    this.kind = kind; this.level = level; const C = CUPS[kind], y0 = C.wall + 0.001, y = y0 + (C.full - y0) * level, r = at(C.prof, y) - C.wall; this.group.visible = level > 0.004; this.r = r; this.top.position.y = this.next.position.y = this.art.position.y = y; this.top.scale.set(r, 1, r); this.next.scale.set(r, 1, r); this.art.scale.set(r * this.big, 1, r * this.big); this.body.visible = !!C.clear;
    if (C.clear) { const p = this.body.geometry.getAttribute("position") as THREE.BufferAttribute; for (let j = 0; j <= 6; j++) { const h = y0 + (y - y0) * (1 - j / 6), q = at(C.prof, h) - C.wall * 0.9; for (let i = 0; i <= 28; i++) { const a = (i / 28) * Math.PI * 2; p.setXYZ(j * 29 + i, Math.sin(a) * q, h, Math.cos(a) * q); } } p.needsUpdate = true; this.body.geometry.computeVertexNormals(); (this.body.material as THREE.MeshStandardMaterial).color.copy(this.color).lerp(this.aim, this.mix); }
  }
  dispose() { this.tex?.dispose(); this.tex2?.dispose(); this.tex3?.dispose(); this.top.geometry.dispose(); this.body.geometry.dispose(); for (const o of [this.top, this.next, this.body, this.art]) (o.material as THREE.Material).dispose(); }
}

/** Everything that stands ready, made once. */
export function baristaThings(T: Things, words: { milk: Record<string, string> }) {
  const word = (s: string, ink = "#3a2a20", back = "#f3eadb") => (g: CanvasRenderingContext2D, w: number, h: number) => { g.fillStyle = back; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineWidth = h * 0.03; g.strokeRect(h * 0.07, h * 0.07, w - h * 0.14, h * 0.86); g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle"; let p = h * 0.56; do { g.font = `800 ${p}px 'Nunito', Arial, sans-serif`; p -= 1; } while (g.measureText(s).width > w - h * 0.4 && p > 8); g.fillText(s, w / 2, h * 0.53); };
  const badge = T.pic(0.07, 0.05, (g, w, h) => { g.fillStyle = "#c79a68"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f3b2c"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${h * 0.36}px 'Colibri Script', cursive`; g.fillText("La Ceiba", w / 2, h * 0.52); }, 3200), white = T.pic(0.07, 0.05, (g, w, h) => { g.fillStyle = "#f4efe4"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f3b2c"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${h * 0.36}px 'Colibri Script', cursive`; g.fillText("La Ceiba", w / 2, h * 0.52); }, 3200);
  /** a picture bent round a cup, towards those who work here (-z) */
  const wrap = (k: Kit, pic: [number, number, number, number], r0: number, r1: number, y0: number, y1: number, a: number) => k.grid("pic", [0, 1].map((v): P3[] => Array.from({ length: 9 }, (_, i): P3 => { const f = -Math.PI / 2 - a / 2 + (i / 8) * a, r = r0 + (r1 - r0) * v + 0.0006; return [Math.cos(f) * r, y0 + (y1 - y0) * v, Math.sin(f) * r]; })), { pic, noCast: true });
  // ---- what is baked: each with its own picture from above, crust, sugar and glaze as they come out of the oven
  type Pic = [number, number, number, number]; const RR = random(12), dab = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string, a: number) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.globalAlpha = a; g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; };
  // A cut spiral of cinnamon and icing or a crown of burst berries. The same bakes
  // sit in the window, on the little board and in the learner's tongs.
  const pastry = (roll: boolean): Pic => T.pic(0.13, 0.13, (g, w, h) => {
    const q = random(roll ? 42 : 84);
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(w / 240, h / 240);
    const dough = g.createRadialGradient(-12, -20, 15, 0, 0, 120);
    dough.addColorStop(0, "#f2c589"); dough.addColorStop(0.79, "#d99043"); dough.addColorStop(1, "#95491f");
    g.fillStyle = dough; g.fillRect(-120, -120, 240, 240);
    for (let i = 0; i < 160; i++) dab(g, 240 * q() - 120, 240 * q() - 120, 4 + 22 * q(), i % 2 ? "rgba(241,195,114,1)" : "rgba(143,66,21,1)", 0.45);
    if (roll) {
      g.lineCap = "round";
      const swirl = (offset: number, ink: string, width: number) => {
        g.strokeStyle = ink; g.lineWidth = width; g.beginPath();
        for (let i = 0; i < 200; i++) {
          const a = i * 0.106, r = 3 + i * 0.53 + offset + Math.sin(4 * a) * 1.5;
          g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        g.stroke();
      };
      swirl(0, "#b46126", 17); swirl(1, "#713017", 8); swirl(11, "#ffdeb1", 6);
      g.strokeStyle = "#ffefcd";
      for (let i = -1; i <= 1; i++) {
        const y = 44 * i;
        g.lineWidth = 6 + 4 * q(); g.beginPath(); g.moveTo(-92, y - 25);
        g.bezierCurveTo(-40, y + 12, 45, y - 20, 98, y + 18); g.stroke();
      }
    } else {
      for (let i = 0; i < 14; i++) {
        const a = 2.4 * i, r = Math.sqrt((i + 0.65) / 14) * 99;
        const x = Math.sin(a) * r, y = Math.cos(a) * r, b = 8 + q() * 6;
        dab(g, x, y, b * 2.1, "rgba(86,28,67,1)", 0.95);
        g.fillStyle = i % 3 ? "#35253c" : "#533153";
        g.beginPath(); g.ellipse(x, y, b, b * 0.82, a, 0, 7); g.fill();
        dab(g, x - 3, y - 3, b * 0.8, "rgba(155,157,205,1)", 0.78);
      }
    }
    for (let j = 0; j < 620; j++) {
      g.fillStyle = j % 3 ? "rgba(255,244,218,.46)" : "rgba(91,44,12,.38)";
      g.fillRect(q() * 240 - 120, q() * 240 - 120, 1.6, 1.6);
    }
    g.restore();
  }, 1900);
  const blueberries = pastry(false), cinnamon = pastry(true);
  const crust = T.pic(0.17, 0.09, (g, w, h) => { g.fillStyle = "#c27a30"; g.fillRect(0, 0, w, h); const n = 9; for (let i = 0; i < n; i++) { const a = (i / n) * w, b = ((i + 1) / n) * w, q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, "#e9bd74"); q.addColorStop(0.16, "#d89a4a"); q.addColorStop(0.55, "#a55f22"); q.addColorStop(0.86, "#7d4415"); q.addColorStop(1, "#5e3110"); g.fillStyle = q; g.fillRect(a, 0, b - a + 1, h); for (let j = 0; j < 9; j++) { g.strokeStyle = j % 2 ? "rgba(240,196,124,.35)" : "rgba(80,38,10,.30)"; g.lineWidth = 0.7 + RR(); g.beginPath(); const x = a + RR() * (b - a); g.moveTo(x, 0); g.bezierCurveTo(x + 3, h * 0.3, x - 3, h * 0.7, x + 2, h); g.stroke(); } } for (const y of [0, h]) { const q = g.createLinearGradient(0, y, 0, h / 2); q.addColorStop(0, "rgba(238,196,124,.75)"); q.addColorStop(0.7, "rgba(238,196,124,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); } for (let i = 0; i < 26; i++) dab(g, RR() * w, RR() * h, w * 0.05, "rgba(92,44,12,1)", 0.22); }, 1900) as Pic;

  const oven = T.pic(0.10, 0.10, (g, w, h) => { g.fillStyle = "#c08a4c"; g.fillRect(0, 0, w, h); for (let n = 0; n < 90; n++) dab(g, RR() * w, RR() * h, w * (0.04 + RR() * 0.08), n % 2 ? "rgba(150,92,42,1)" : "rgba(224,178,112,1)", 0.35); const q = g.createRadialGradient(w / 2, h / 2, w * 0.3, w / 2, h / 2, w * 0.5); q.addColorStop(0, "rgba(120,66,24,0)"); q.addColorStop(1, "rgba(112,60,22,.8)"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let n = 0; n < 15; n++) { const f = n * 2.4, r = w * 0.40 * Math.sqrt((n + 0.5) / 15), z = w * (0.03 + RR() * 0.028), x = w / 2 + Math.cos(f) * r, y = h / 2 + Math.sin(f) * r; dab(g, x, y + z * 0.4, z * 1.9, "rgba(70,34,12,1)", 0.55); g.fillStyle = "#2c140b"; g.beginPath(); g.ellipse(x, y, z, z * 0.8, f, 0, 7); g.fill(); dab(g, x - z * 0.3, y - z * 0.3, z * 0.6, "rgba(120,74,50,1)", 0.8); } }, 1900) as Pic;
  /** a round thing with its picture laid on from above; `prof` from the middle out and down */ const laid = (k: Kit, mat: string, pic: Pic, prof: Prof, R: number, seg = 34, bump: (a: number, r: number) => number = () => 0) => { const rows = prof.map(([r, y]): P3[] => Array.from({ length: seg + 1 }, (_, i): P3 => { const a = -(i / seg) * Math.PI * 2, d = bump(a, r); return [Math.cos(a) * (r + d * 0.4), y + d, Math.sin(a) * (r + d * 0.4)]; })), n0 = k.pieces.length; k.grid(mat, rows, { pic, flip: true }); const p = k.pieces[n0]; for (let i = 0; i < p.uv.length / 2; i++) { const row = Math.floor(i / (seg + 1)), a = -((i % (seg + 1)) / seg) * Math.PI * 2, r = Math.min(0.5, (prof[row][0] / R) * 0.5); p.uv[i * 2] = pic[0] + (pic[2] - pic[0]) * (0.5 + Math.cos(a) * r); p.uv[i * 2 + 1] = pic[1] + (pic[3] - pic[1]) * (0.5 - Math.sin(a) * r); } };
  const muffin = (k: Kit, x: number, y: number, z: number, turn: number) => k.at(x, y, z, turn, () => {
    laid(k, "pic", blueberries, [[0.001, 0.061], [0.022, 0.058], [0.038, 0.051], [0.049, 0.041], [0.050, 0.033], [0.041, 0.029]],
      0.051, 40, (a, r) => r > 0.01 ? 0.0004 * Math.sin(5 * a + r * 92) : 0);
    k.grid("linen", [0, 1].map(t => Array.from({ length: 41 }, (_, i): P3 => {
      const a = -Math.PI * i / 20, r = 0.033 + 0.01 * t - 0.001 * (i % 2);
      return [r * Math.cos(a), t * 0.033, r * Math.sin(a)];
    })), { tint: hex("#bf905c") });
  });
  const roll = (k: Kit, x: number, y: number, z: number, turn: number) => k.at(x, y, z, turn, () =>
    laid(k, "pic-gloss", cinnamon, [[0.001, 0.044], [0.018, 0.043], [0.036, 0.041], [0.048, 0.038], [0.054, 0.032], [0.054, 0.009], [0.049, 0]],
      0.056, 40, (a, r) => r > 0.01 && r < 0.05 ? 0.0012 * Math.cos(r * 390 - a) : 0));

  const biscuit = (k: Kit, x: number, y: number, z: number, s: number) => k.at(x, y, z, 0.4, () => laid(k, "pic", oven, [[0.001, 0.0125], [0.014, 0.0128], [0.028, 0.0122], [0.038, 0.0100], [0.0435, 0.0055], [0.043, 0.001], [0.040, 0]], 0.044, 34, (a, r) => 0.0011 * Math.sin(a * 7 + r * 310) * Math.sin(a * 3 + 1)), s);
  const horn = (k: Kit, x: number, y: number, z: number, s: number, turn: number) => k.at(x, y, z, turn, () => { const n = 54, m = 18; k.grid("pic-gloss", Array.from({ length: m + 1 }, (_, j): P3[] => Array.from({ length: n + 1 }, (_, i): P3 => { const u = i / n, a = Math.PI * (0.14 + u * 0.72), thick = Math.sin(Math.PI * Math.min(1, Math.max(0, u * 0.94 + 0.03))) ** 0.62, step = (u * 9) % 1, r = (0.0055 + 0.0195 * thick) * (0.90 + 0.13 * (1 - step) ** 1.5), f = (j / m) * Math.PI * 2, R = 0.058; return [Math.cos(a) * (R + Math.cos(f) * r) , Math.max(0.0006, 0.0175 * (0.35 + 0.65 * thick) + Math.sin(f) * r * 0.92), Math.sin(a) * (R + Math.cos(f) * r) - 0.042]; })), { pic: crust, tint: [1, 0.96, 0.92] }); }, s);
  const tray = T.make("tray", (k) => { const w = 0.45, d = 0.285, o = { tint: [0.52, 0.33, 0.17] as RGB, lm: 8 }; k.box("oak", 0, 0, 0, w, 0.011, d, { ...o, bevel: 0.004, skip: "" }); for (const s of [-1, 1]) { k.box("oak", 0, 0.004, s * (d / 2 - 0.005), w, 0.019, 0.010, { ...o, bevel: 0.003 }); k.box("oak", s * (w / 2 - 0.005), 0.004, 0, 0.010, 0.019, d, { ...o, bevel: 0.003 }); const X = s * (w / 2 + 0.036), z = 0.066; rod(k, "brass", [[s * (w / 2 - 0.002), 0.014, -z], [X - s * 0.010, 0.034, -z], [X, 0.055, -z + 0.012], [X, 0.058, 0], [X, 0.055, z - 0.012], [X - s * 0.010, 0.034, z], [s * (w / 2 - 0.002), 0.014, z]], 0.0062, { tint: BRASS, steps: 5, seg: 10 }); }
    k.box("petate", 0.012, 0.011, 0, w - 0.075, 0.0016, d - 0.05, { tint: [0.92, 0.74, 0.48], bevel: 0.0005 }); });
  const saucer = T.make("saucer", (k) => { k.lathe("gloss", 0, 0, 0, [[0.040, 0], [0.058, 0.003], [0.088, 0.014], [0.087, 0.0165], [0.050, 0.0075]], 40, { tint: STONE }); k.lathe("gloss", 0, 0, 0, [[0.0505, 0.0078], [0.0475, 0.0058]], 40, { tint: mul(STONE, 0.62) }); k.lathe("gloss", 0, 0, 0, [[0.0475, 0.0058], [0.030, 0.0060], [0.001, 0.0060]], 40, { tint: mul(STONE, 0.86) }); k.lathe("gloss", 0, 0.0004, 0, [[0.0876, 0.0158], [0.0838, 0.0154]], 40, { tint: SAGE, noCast: true }); }, 0.45, true), spoon = T.make("spoon", (k) => { rod(k, "chrome", [[-0.075, 0.0165, -0.012], [-0.062, 0.017, 0.030], [-0.050, 0.013, 0.062]], 0.0019, { tint: STEEL }); soft(k, "chrome", -0.0795, 0.0145, -0.026, 0.021, 0.004, 0.032, { tint: STEEL, e: 0.9, seg: 12, rows: 4 }); });
  const cup: Record<Kind, THREE.Group> = {
    cup: T.make("cup", (k) => { const C = CUPS.cup; vessel(k, "gloss", 0, 0, 0, C.prof, C.wall, { tint: STONE, seg: 34 }); k.lathe("gloss", 0, C.h - 0.0095, 0, [[0.0563, 0], [0.0572, 0.0085]], 34, { tint: SAGE, noCast: true }); rod(k, "gloss", curve([[0.048, 0.054, -0.030], [0.066, 0.054, -0.044], [0.071, 0.037, -0.047], [0.056, 0.019, -0.036], [0.038, 0.017, -0.026]], 4), 0.0048, { tint: STONE, steps: 1, seg: 8 }); }, 0.45, true),
    clay: T.make("clay", (k) => { const C = CUPS.clay; vessel(k, "clay", 0, 0, 0, C.prof, C.wall, { tint: CLAY, seg: 30 }); k.lathe("gloss", 0, 0.076, 0, [[0.0432, 0], [0.0452, 0.018]], 30, { tint: [0.62, 0.42, 0.2], noCast: true }); k.lathe("gloss", 0, 0.036, 0, [[0.0505, 0], [0.0528, 0.010], [0.0508, 0.020]], 30, { tint: hex("#3f2418"), noCast: true }); rod(k, "clay", curve([[0.034, 0.080, -0.024], [0.056, 0.074, -0.040], [0.058, 0.046, -0.041], [0.038, 0.030, -0.027]], 4), 0.0056, { tint: CLAY, steps: 1, seg: 8 }); }, 0.45, true),
    glass: T.make("glass", (k) => { const C = CUPS.glass; k.lathe("shine", 0, 0, 0, C.prof, 30, { noCast: true }); k.lathe("pane", 0, 0, 0, [...C.prof, [C.prof[3][0] - 0.0028, 0.149], [0.0355 - 0.0028, 0.090], [0.0275, 0.008], [0.001, 0.007]], 30, { noCast: true }); k.lathe("pane", 0, 0, 0, [[0.030, 0], [0.001, 0.0005]], 24, { noCast: true }); k.lathe("gloss", 0, C.h - 0.001, 0, [[0.0385, 0], [0.0372, 0.0016], [0.0358, 0]], 30, { tint: [0.75, 0.88, 0.84], noCast: true }); }),
    paper: T.make("paper", (k) => { const C = CUPS.paper; vessel(k, "lacquer", 0, 0, 0, C.prof, C.wall, { tint: [0.90, 0.88, 0.83], seg: 30 }); k.lathe("painted", 0, 0.034, 0, [[0.0348, 0], [0.0352, 0.0004], [0.0412, 0.052], [0.0408, 0.0524]], 30, { tint: KRAFT }); wrap(k, badge, 0.0357, 0.0402, 0.0415, 0.0790, 1.35); k.lathe("gloss", 0, C.h, 0, [[0.0425, -0.001], [0.0436, 0], [0.0430, 0.0016], [0.0415, 0]], 30, { tint: [0.95, 0.93, 0.88] }); }, 0.45, true),
    clear: T.make("clear", (k) => { const C = CUPS.clear; k.lathe("shine", 0, 0, 0, C.prof, 30, { noCast: true }); k.lathe("pane", 0, 0, 0, C.prof, 30, { noCast: true }); k.lathe("pane", 0, 0, 0, [[0.030, 0], [0.001, 0.001]], 20, { noCast: true }); k.lathe("gloss", 0, C.h, 0, [[0.0455, -0.0015], [0.0468, 0], [0.0455, 0.0015]], 30, { tint: [0.85, 0.92, 0.9] }); wrap(k, white, 0.0372, 0.0398, 0.050, 0.078, 1.0); }),
  };
  const lid = T.make("lid", (k) => { k.lathe("gloss", 0, 0, 0, [[0.0438, -0.004], [0.0452, -0.002], [0.0450, 0.004], [0.0425, 0.0065], [0.0400, 0.0125], [0.0375, 0.0132], [0.0355, 0.0105], [0.001, 0.0102]], 32, { tint: INK }); k.box("gloss", 0, 0.0128, -0.0365, 0.013, 0.0012, 0.004, { tint: [0.005, 0.004, 0.004] }); }), dome = T.make("dome", (k) => { k.lathe("pane", 0, 0, 0, [[0.0468, 0], [0.0466, 0.006], [0.040, 0.024], [0.024, 0.036], [0.008, 0.039]], 30, { noCast: true }); k.lathe("gloss", 0, 0, 0, [[0.0472, -0.003], [0.0482, 0], [0.0470, 0.003]], 30, { tint: [0.86, 0.92, 0.9] }); rod(k, "lacquer", [[0.004, -0.10, 0.012], [0, 0.03, 0], [-0.012, 0.115, -0.022]], 0.0034, { tint: hex("#3f7f6e"), seg: 8 }); });
  /** more lids, one in the other, where the hand takes them; how high the top one lies */ const pile = T.make("lids", (k) => { for (let i = 0; i < 5; i++) k.lathe("gloss", 0, 0.004 + 0.0075 * i, 0, [[0.0438, -0.004], [0.0452, -0.002], [0.0450, 0.004], [0.0425, 0.0065], [0.0400, 0.0125], [0.0375, 0.0132], [0.0355, 0.0105], [0.001, 0.0102]], 24, { tint: INK }); });
  /** a paper napkin, folded once, on which pastries lie */ const napkin = T.make("napkin", (k) => { k.box("linen", 0, 0, 0, 0.125, 0.0016, 0.125, { tint: [0.93, 0.92, 0.89], bevel: 0.0006 }); k.box("linen", 0.002, 0.0016, -0.001, 0.120, 0.0012, 0.121, { tint: [0.97, 0.96, 0.93], bevel: 0.0005 }); k.box("linen", 0, 0.0029, 0.045, 0.118, 0.0002, 0.0022, { tint: SAGE, noCast: true }); });
  const food: Record<string, THREE.Group> = {
    croissant: T.make("croissant", (k) => horn(k, 0, 0, 0, 1.1, 0.5)),
    blueberry_muffin: T.make("blueberry_muffin", (k) => muffin(k, 0, 0, 0, 0.3)),
    cinnamon_roll: T.make("cinnamon_roll", (k) => roll(k, 0, 0, 0, 0)),
    cookie: T.make("cookie", (k) => biscuit(k, 0, 0, 0, 1.05)),
  };
  // ---- what one pours from: the grip at the right (-x), the spout at the left (+x)
  const spouted = (k: Kit, mat: string, prof: Prof, tint: RGB, out: number, wall = 0.003) => { const n = 34, inner = prof.slice().reverse().filter(([, h]) => h > wall * 2).map(([r, h]): [number, number] => [Math.max(0.002, r - wall), h]), all: Prof = [[prof[0][0] * 0.4, 0], ...prof, ...inner, [0.002, wall * 2]], top = prof[prof.length - 1][1]; k.grid(mat, all.map(([r, h]) => Array.from({ length: n + 1 }, (_, i): P3 => { const a = -(i / n) * Math.PI * 2, c = Math.cos(a), f = Math.max(0, c) ** 9 * Math.max(0, (h / top - 0.72) / 0.28) ** 1.4; return [c * (r + out * f), h + out * 0.35 * f, Math.sin(a) * r * (1 - 0.12 * f)]; })), { tint }); };
  const ear = (k: Kit, mat: string, tint: RGB, x: number, y0: number, y1: number, out: number, r: number) => rod(k, mat, curve([[-x, y1, 0], [-x - out * 0.8, y1 + 0.004, 0], [-x - out, y1 - 0.02, 0], [-x - out, y0 + 0.02, 0], [-x - out * 0.7, y0 - 0.002, 0], [-x, y0 + 0.004, 0]], 5), r, { tint, steps: 1, seg: 9 });
  const jug = (y: number, x: number, r: number): Handle => ({ p: V3(-x, y, 0), up: V3(0, 1, 0), palm: V3(1, 0, 0.15).normalize(), r, slant: 0.06, off: 0.011, fat: 0.008 });
  const tools: Record<string, { o: THREE.Group; h: Handle; spout: V3T; at: [number, number] }> = {
    milk: { o: T.make("pitcher", (k) => { spouted(k, "chrome", [[0.041, 0], [0.043, 0.006], [0.046, 0.045], [0.037, 0.085], [0.040, 0.110]], STEEL, 0.017); k.lathe("gloss", 0, 0.092, 0, [[0.034, 0], [0.0001, 0.0004]], 26, { tint: hex("#fbf1df") }); ear(k, "chrome", STEEL, 0.040, 0.026, 0.096, 0.052, 0.0056); }), h: jug(0.062, 0.092, 0.0056), spout: V3(0.055, 0.116, 0), at: [-1.99, -3.60] },
    coffee: { o: T.make("server", (k) => { spouted(k, "chrome", [[0.052, 0], [0.055, 0.008], [0.053, 0.060], [0.043, 0.125], [0.040, 0.150]], [0.62, 0.62, 0.63], 0.016); k.lathe("lacquer", 0, 0.150, 0, [[0.0400, 0], [0.0385, 0.008], [0.012, 0.012], [0.009, 0.024], [0.001, 0.026]], 24, { tint: INK }); ear(k, "lacquer", INK, 0.044, 0.040, 0.128, 0.054, 0.0072); }), h: jug(0.083, 0.098, 0.0072), spout: V3(0.055, 0.155, 0), at: [-2.05, -3.41] },
    olla: { o: T.make("peltre", (k) => { spouted(k, "gloss", [[0.060, 0], [0.062, 0.006], [0.057, 0.070], [0.046, 0.140], [0.047, 0.146]], PELTRE, 0.020); k.lathe("gloss", 0, 0.1455, 0, [[0.0475, 0], [0.0485, 0.002], [0.0465, 0.0036]], 30, { tint: [0.9, 0.9, 0.88] }); k.lathe("gloss", 0, 0.125, 0, [[0.044, 0], [0.001, 0.001]], 24, { tint: hex("#3a170b") }); const q = random(5); for (let i = 0; i < 46; i++) { const a = q() * 6.28, y = 0.012 + q() * 0.11, r = at([[0.060, 0], [0.062, 0.006], [0.057, 0.070], [0.046, 0.140]], y) + 0.0003, z = 0.0013 + q() * 0.0018; k.poly("gloss", [Math.cos(a) * r, y, Math.sin(a) * r], [-Math.sin(a), 0, Math.cos(a)], [0, 1, 0], [[-z, 0], [0, -z], [z, 0], [0, z]], [], { tint: [0.85, 0.87, 0.88], noCast: true, flip: true, pc: true }); } ear(k, "gloss", PELTRE, 0.050, 0.036, 0.126, 0.056, 0.0066); }), h: jug(0.080, 0.106, 0.0066), spout: V3(0.066, 0.152, 0), at: [-2.24, -3.35] },
    chocolate: { o: T.make("jarra", (k) => { spouted(k, "clay", [[0.044, 0], [0.062, 0.030], [0.066, 0.062], [0.046, 0.110], [0.050, 0.140]], CLAY, 0.018, 0.005); k.lathe("gloss", 0, 0.120, 0, [[0.043, 0], [0.001, 0.001]], 24, { tint: hex("#5b2f1c") }); k.lathe("gloss", 0, 0.040, 0, [[0.0632, 0], [0.0668, 0.018], [0.0652, 0.034]], 30, { tint: hex("#3f2418"), noCast: true }); ear(k, "clay", CLAY, 0.052, 0.042, 0.124, 0.062, 0.0076); }), h: jug(0.082, 0.114, 0.0076), spout: V3(0.068, 0.146, 0), at: [-2.22, -3.55] },
    horchata: { o: T.make("jug", (k) => { const P: Prof = [[0.050, 0], [0.052, 0.006], [0.057, 0.090], [0.050, 0.150], [0.054, 0.178]]; k.lathe("gloss", 0, 0.006, 0, [[0.048, 0], [0.0545, 0.082], [0.0505, 0.118], [0.001, 0.119]], 30, { tint: hex("#efe3cb") }); spouted(k, "pane", P, [1, 1, 1], 0.017, 0.0026); ear(k, "pane", [1, 1, 1], 0.052, 0.050, 0.150, 0.054, 0.0072); rod(k, "clay", [[0.01, 0.06, 0.01], [0.022, 0.21, -0.02]], 0.006, { tint: hex("#7a4522") }); }), h: jug(0.098, 0.106, 0.0072), spout: V3(0.071, 0.184, 0), at: [-2.42, -3.45] },
  };
  const labels = Object.fromEntries(Object.entries(words.milk).map(([id, w]) => { const p = T.pic(0.052, 0.022, word(w), 4200), g = T.make("label-" + id, (k) => wrap(k, p, 0.0462, 0.0460, 0.026, 0.048, 1.1)); g.visible = false; tools.milk.o.add(g); return [id, g]; }));
  const bucket = T.make("bucket", (k) => { vessel(k, "chrome", 0, 0, 0, [[0.060, 0], [0.066, 0.006], [0.082, 0.120], [0.085, 0.124]], 0.003, { tint: STEEL, seg: 32 }); const q = random(8); for (let i = 0; i < 16; i++) k.at((q() - 0.5) * 0.10, 0.082 + q() * 0.02, (q() - 0.5) * 0.10, q() * 3, () => k.box("gloss", 0, 0, 0, 0.026, 0.024, 0.026, { tint: [0.80, 0.90, 0.92], bevel: 0.005, skip: "" })); }), scoop = T.make("scoop", (k) => { k.grid("chrome", Array.from({ length: 9 }, (_, j): P3[] => { const a = Math.PI + (j / 8) * Math.PI; return [0, 0.03, 0.075, 0.088].map((z, i): P3 => [Math.cos(a) * (i ? 0.030 : 0.012), Math.sin(a) * (i ? 0.028 : 0.012) + (i === 3 ? 0.004 : 0), z]); }), { tint: STEEL }); rod(k, "chrome", [[0, -0.004, 0.004], [0, 0.004, -0.03], [0, 0.006, -0.105]], 0.0068, { tint: STEEL, seg: 9 }); }), cube = T.make("cube", (k) => k.box("gloss", 0, -0.012, 0, 0.026, 0.024, 0.026, { tint: [0.80, 0.90, 0.92], bevel: 0.006, skip: "" }));
  const tongs = T.make("tongs", (k) => { for (const s of [-1, 1]) k.grid("chrome", [[-0.105, 0.004, 0.0075], [-0.02, 0.007, 0.0072], [0.05, 0.014, 0.0068], [0.10, 0.030, 0.010], [0.118, 0.030, 0.011]].map(([z, y, w]): P3[] => [[-w, s * y, z], [w, s * y, z]]), { tint: STEEL, flip: s > 0 }); for (const s of [-1, 1]) k.grid("chrome", [[-0.105, 0.003, 0.0075], [-0.02, 0.006, 0.0072], [0.05, 0.013, 0.0068], [0.10, 0.029, 0.010], [0.118, 0.029, 0.011]].map(([z, y, w]): P3[] => [[-w, s * y, z], [w, s * y, z]]), { tint: STEEL, flip: s < 0 }); });
  // ---- to go: a paper bag with its top turned over; what waits at the side
  const bag = T.make("bag", (k) => { const w = 0.125, d = 0.075, h = 0.165, P = (y: number, f: number): P3[] => { const a = w / 2, b = (d / 2) * f; return [[-a, y, -b], [0, y, -b * 1.04], [a, y, -b], [a * (0.9 + 0.1 * f), y, 0], [a, y, b], [0, y, b * 1.04], [-a, y, b], [-a * (0.9 + 0.1 * f), y, 0], [-a, y, -b]]; }; k.grid("painted", [P(0, 1), P(0.04, 1.02), P(0.09, 0.96), P(0.135, 0.5), P(h, 0.07)].map((r) => r.slice().reverse()), { tint: KRAFT }); k.box("painted", 0, h - 0.026, 0.0045, w * 0.99, 0.028, 0.007, { tint: mul(KRAFT, 1.08), bevel: 0.001 }); k.rect("pic", [0.036, 0.050, -d * 0.5 - 0.0012], [-0.072, 0, 0], [0, 0.050, 0], { pic: badge, noCast: true }); });
  const stacks = T.make("stacks", (k) => { const n = 7; for (let i = 0; i < n; i++) k.lathe("lacquer", -0.42, 0.013 * i, -3.42, [[0.0295, 0], [0.0425, 0.112], [0.0436, 0.1125], [0.0410, 0.112]], 24, { tint: [0.90, 0.88, 0.83] }); for (let i = 0; i < 6; i++) k.lathe("gloss", -0.30, 0.0075 * i, -3.40, [[0.0452, 0], [0.0450, 0.006], [0.0400, 0.0145], [0.001, 0.0125]], 24, { tint: INK }); for (const [x, z, m] of [[-0.36, -3.56, 3], [-0.50, -3.56, 2]] as const) for (let i = 0; i < m; i++) { vessel(k, "gloss", x, i * 0.034, z, CUPS.cup.prof, 0.004, { tint: [STONE, SAGE, STONE][i], seg: 26 }); } });
  const board = T.make("board", (k) => { const w = 0.52, d = 0.24; k.box("oak", 0, 0, 0, w, 0.022, d, { tint: [0.36, 0.2, 0.1], bevel: 0.006 }); k.box("linen", 0, 0.022, 0, w - 0.05, 0.0012, d - 0.05, { tint: [0.95, 0.93, 0.88] }); const y = 0.0235; muffin(k, 0.19, y, 0.02, 0.2); muffin(k, 0.093, y, -0.035, 1); horn(k, -0.015, y, 0.035, 1.05, 0.4); horn(k, -0.03, y, -0.055, 1.0, 0.8); roll(k, -0.124, y, 0.04, 1); roll(k, -0.202, y, -0.041, 2); });
  const side = T.make("side", (k) => { k.box("oak", 0, 0, 0, 0.30, 0.017, 0.25, { tint: [0.36, 0.2, 0.1], bevel: 0.005 }); k.box("linen", 0, 0.017, 0, 0.27, 0.0012, 0.22, { tint: [0.95, 0.93, 0.88] }); });
  const slab = T.make("slab", (k) => { /* (the whole depth of the counter, its edge turned down over the stone's on the learner's side, as on the photograph) */ const D0 = -0.592, n = 7, b = 1.23 / n; for (let i = 0; i < n; i++) k.box("oak", -0.13, 0, D0 + (i + 0.5) * b, 2.24, 0.018, b - 0.0005, { tint: mul([0.43, 0.285, 0.165], [0.96, 1, 0.9, 1.08, 0.95, 1.04, 0.92][i]), bevel: 0.0015, off: [i * 0.7, i * 0.31], lm: 8 }); });
  /** (what is turned down over the stone's edge: a piece of its own, because light falls off towards a thing's own foot) */ const apron = T.make("apron", (k) => k.box("oak", -0.13, 0.2, -0.5985, 2.24, 0.0815, 0.013, { tint: [0.43, 0.285, 0.165], bevel: 0.004, skip: "", off: [2.1, 0.4], lm: 8 }));
  const till = T.make("till", (k) => { k.box("oak", 0, 0, 0, 0.150, 0.016, 0.075, { tint: OAK, bevel: 0.004 }); k.poly("lacquer", [0, 0.014, 0.020], [1, 0, 0], [0, 0.94, 0.34], [[-0.068, 0], [0.068, 0], [0.068, 0.085], [-0.068, 0.085]], [], { tint: INK }); k.poly("lacquer", [0, 0.014, 0.012], [-1, 0, 0], [0, 0.94, 0.34], [[-0.068, 0], [0.068, 0], [0.068, 0.085], [-0.068, 0.085]], [], { tint: INK }); });
  const show = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 144; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(0.124, 0.070), new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.30, 0.30, 0.30) })); m.name = "price"; m.position.set(0, 0.0565, 0.0258); m.rotation.set(-0.347, Math.PI, 0, "YXZ"); m.position.z = 0.0252; till.add(m); const w = (s: string) => { const g = c.getContext("2d")!; g.fillStyle = "#10201c"; g.fillRect(0, 0, 256, 144); g.fillStyle = "#bdf0c8"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "800 70px 'Nunito', Arial, sans-serif"; g.fillText(s, 128, 78); t.needsUpdate = true; }; w("$0"); return { set: w, dispose() { t.dispose(); m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }; })();
  return { tray, saucer, spoon, cup, lid, dome, pile, napkin, food, tools, labels, bucket, scoop, cube, tongs, bag, stacks, slab, apron, board, side, till, show };
}
type V3T = ReturnType<typeof V3>;
export type BaristaThings = ReturnType<typeof baristaThings>;
/** How whoever stands opposite takes the tray, once it is held up for them: at its sides, near their own corners, the fingers under it, the thumbs on top. */
export const trayUnder = (s: 0 | 1): Handle => { const k = s ? 1 : -1, a = V3(-k * 0.80, 0, -0.60).normalize(); return { p: V3(k * 0.2235, 0.0004, 0.092), up: V3(-a.z, 0, a.x).multiplyScalar(k), palm: V3(k * 0.04, 1, 0.06).normalize(), r: 0, by: "under", off: 0.025 }; };
/** … and how whoever works here has it: a fist round each brass handle from outside, the palms to each other, the thumbs ahead on top. */
export const trayHold = (s: 0 | 1): Handle => ({ p: V3((s ? -1 : 1) * 0.261, 0.0575, -0.006), up: V3(0, 0, 1), palm: V3((s ? 1 : -1) * 0.92, 0.38, 0).normalize(), r: 0.0062, slant: 0.6, thumb: "along", off: 0.011, fat: 0.008 });
/** The tips of two fingers on a saucer's rim, while the other hand pours: from the side where the arm doesn't hide the cup. */
export const rimTouch: Handle = (() => { const d = V3(-0.80, 0, -0.60).normalize(); return { p: V3(d.x * 0.083, 0.0163, d.z * 0.083), up: V3(d.z, 0, -d.x), palm: V3(-d.x * 0.30, -0.95, -d.z * 0.30).normalize(), r: 0, by: "touch", off: 0.0004 } as Handle; })();
