// The small things one is given at the end of a conversation (src/game/keepsake.ts): a ticket, a key, a paper cup, a shell. The game says
// which and for how long; here it lies in the learner's right hand: they look at it for a moment, then carry it along. What is printed
// on it is made up, in the town's own language (Maple Harbor: `EN`). In the hand's own frame (hero.ts `grip`): x out of the palm, y towards the thumb, z along the fingers.
import * as THREE from "three";
import type { KeepsakeKind } from "../../content/keepsakes";
import { useStore } from "../../state/store";
import { EDITION } from "../../edition";
import type { Hero } from "./hero";
import type { Pose } from "./hero-move";
import { looseMaterial, type Tier } from "./materials";
import { SERIF, TALL, fit } from "./rooms/letters";

/** What the game shows in the learner's hand. `k`: 1, or less while it goes away. */
export interface Gift { kind: KeepsakeKind; since: number; k: number; straw: boolean; large: boolean; /** the camera looks at it from near */ close: boolean }
type G = CanvasRenderingContext2D; type P2 = [number, number];
const SANS = "Nunito, 'Arial Rounded MT Bold', Arial, sans-serif", HAND = "'Colibri Hand', 'Segoe Print', cursive", up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), m4 = new THREE.Matrix4();
/** What stands there in Maple Harbor: the flight, the ninety days, the doctor and her pills are those of the game's own talks. */
const EN: Record<string, string> = {
  "MÉXICO": "U.S.A.", ENTRADA: "ADMITTED", "PUERTO COLIBRÍ": "MAPLE HARBOR", "Puerto Colibrí": "Maple Harbor", "180": "90", "DÍAS": "DAYS",
  "AEROCOLIBRÍ": "HARBOR AIR", "PASE DE ABORDAR": "BOARDING PASS", PCB: "MHB", MEX: "BOS", "PUERTA 4 · ASIENTO 12A": "GATE 8 · FLIGHT 223", "ABORDAJE 17:20": "BOARDING 7:30 a.m.", "12A": "GROUP 3", "12": "412",
  "EQUIPAJE · 1 PIEZA": "BAGGAGE · 1 PIECE", BOLETO: "TICKET", "ADMITE UNO": "ADMIT ONE", "Nº 0482": "No. 0482", "NOTA DE VENTA": "RECEIPT", TOTAL: "PAYMENT", "$ 184.00": "PAID", "¡Gracias por su visita!": "Thank you! Come again!",
  "Colibrí": "Maple", GRACIAS: "THANK YOU", "LÍNEA CLARA": "BRIGHTLINE", "Sofía Lara Cruz": "Let’s keep in touch", "Av. Colibrí 52 · Puerto Colibrí": "Main Street · Maple Harbor", PERSONAL: "STAFF",
  "No olvidar:": "Don’t forget:", "mañana, 10:30": "Tomorrow, 10:30 a.m.", "¡con calma!": "No rush!",
  "Dr. Ernesto Fuentes Rivas": "Dr. Carter", "RECETA MÉDICA": "PRESCRIPTION", "Paracetamol 500 mg": "Directions", "1 tableta cada 8 horas,": "1 pill twice a day,", "por 3 días": "after meals for five days", "Mucha agua y descanso": "Rest and lots of water",
};
const text = (g: G, t: string, x: number, y: number, w: number, h: number, c: string, font = SANS, wt = "800") => { g.fillStyle = c; g.textBaseline = "middle"; fit(g, EDITION.id === "es" ? t : EN[t] ?? t, x, y, w, h, font, wt); };
const bars = (g: G, x: number, y: number, w: number, h: number) => { g.fillStyle = "#1c1c1e"; for (let i = 0, a = x; a < x + w; i++) { const b = 1 + ((i * 7) % 4); g.fillRect(a, y, b, h); a += b + 1 + ((i * 5) % 3); } };

class Maker {
  readonly root = new THREE.Group(); private bin: { dispose(): void }[] = [];
  constructor(private tier: Tier) { this.root.name = "real-gift"; }
  mat(color: string, o: THREE.MeshPhysicalMaterialParameters & { physical?: boolean } = {}) { const m = looseMaterial({ tier: this.tier }, { color, roughness: 0.6, ...o }, undefined, "gift" + (o.map ? "m" : "") + (o.transparent ? "t" : "")); this.bin.push(m); return m; }
  add(g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.name = "gift"; this.root.add(o); this.bin.push(g); return o; }
  /** A printed picture `w` by `h` pixels. */
  print(w: number, h: number, draw: (g: G, w: number, h: number) => void) { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!; g.textAlign = "center"; draw(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; this.bin.push(t); return t; }
  /** A sheet of paper or a card in the hand, its print towards the learner: `w` across, `h` along the fingers (that is up as they look at it), its lower edge `low` from the palm's middle; `bow`: how much it bends. */
  sheet(w: number, h: number, map: THREE.Texture, o: { bow?: number; low?: number; back?: string; rough?: number; t?: number; x?: number; y?: number } = {}) {
    const g = new THREE.PlaneGeometry(w, h, 12, 8), p = g.getAttribute("position"), n = p.count; for (let i = 0; i < n; i++) { const y = p.getX(i), z = p.getY(i), a = y / w, b = z / h, B = o.bow ?? 0; p.setXYZ(i, (o.x ?? 0.0085) + B * (4 * b * b - 0.4) + B * 0.7 * (1 - 4 * a * a), y + (o.y ?? 0), z + h / 2 + (o.low ?? 0.012)); } g.computeVertexNormals(); const f = this.add(g, this.mat("#ffffff", { map, roughness: o.rough ?? 0.75 })), back = g.clone(), ix = back.getIndex()!; for (let i = 0; i < ix.count; i += 3) { const t = ix.getX(i); ix.setX(i, ix.getX(i + 1)); ix.setX(i + 1, t); } back.translate(-(o.t ?? 0.0006), 0, 0); back.computeVertexNormals(); this.add(back, this.mat(o.back ?? "#f4efe2", { roughness: 0.8 })); return f;
  }
  lathe(p: P2[], m: THREE.Material, seg = this.tier === "pc" ? 40 : 28) { return new THREE.Mesh(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), seg), m); }
  turned(p: P2[], m: THREE.Material, x: number, y: number, z: number) { const o = this.lathe(p, m); this.bin.push(o.geometry); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; this.root.add(o); return o; }
  tube(p: [number, number, number][], r: number, m: THREE.Material, seg = 24) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((a) => new THREE.Vector3(...a))), seg, r, 8), m); }
  dispose() { this.root.removeFromParent(); for (const b of this.bin) b.dispose(); }
}
/** A key: bow, shaft and teeth, along z from `z`. */
function key(M: Maker, m: THREE.Material, z: number, y: number, tilt: number, round = true) { const g = new THREE.Group(), s = new THREE.Shape(); if (round) s.absarc(0, 0, 0.012, 0, 7, false); else { s.moveTo(-0.011, -0.010); s.lineTo(0.011, -0.010); s.lineTo(0.013, 0.008); s.lineTo(-0.013, 0.008); } const h = new THREE.Path(); h.absarc(0, 0.003, 0.0042, 0, 7, true); s.holes.push(h); const bow = new THREE.ExtrudeGeometry(s, { depth: 0.0018, bevelEnabled: false, curveSegments: 16 }), t = new THREE.Shape([[-0.0036, -0.010], [0.0036, -0.010], [0.0036, -0.046], [0, -0.049], [-0.0036, -0.045], [-0.0014, -0.042], [-0.0036, -0.038], [-0.0012, -0.034], [-0.0036, -0.030]].map(([a, b]) => new THREE.Vector2(a, b))), shaft = new THREE.ExtrudeGeometry(t, { depth: 0.0016, bevelEnabled: false }); for (const q3 of [bow, shaft]) { const o = M.add(q3, m); o.removeFromParent(); g.add(o); } g.rotation.set(tilt, Math.PI / 2, 0, "YXZ"); g.position.set(0.010, y, z); M.root.add(g); return g; }

/** How each lies in the hand: which gesture shows it, how the fingers go on holding it, and whether it hangs or stands by its weight. */
interface Way { pose: Pose | null; look: number; /** the fingers while it is looked at, and how far it lies out of the palm then */ show?: string; out?: number; carry: string; plumb?: "down" | "up" }
const flat: Way = { pose: "phone", look: 4.2, show: "open", out: 0.007, carry: "phone" }, small: Way = { pose: "phone", look: 4.2, show: "loose", out: 0.011, carry: "grip" }, drink: Way = { pose: "cup", look: 1e9, carry: "grip" };
/** (the live Maple Harbor has a slate pebble and an oak leaf, the other town a coconut, a picture card and a shell) */
type Kind = KeepsakeKind | "cold_coconut" | "loteria_card" | "seashell" | "pebble" | "leaf";
const WAY: Record<Kind, Way> = { slate_pebble: small, oak_leaf: flat, cue_chalk: small, passport_stamp: flat, boarding_pass: flat, baggage_tag: flat, ticket: flat, room_key: small, home_key: small, car_key: small, map: flat, cold_coconut: { ...drink, plumb: "up" }, coffee_cup: { ...drink, plumb: "up" }, receipt: flat, shopping_bag: { pose: null, look: 0, carry: "grip", plumb: "down" }, business_card: flat, badge: flat, note: flat, flower: { ...small, look: 5 }, loteria_card: flat, balloon: { pose: null, look: 0, carry: "grip", plumb: "up" }, water_bottle: { ...drink, plumb: "up" }, prescription: flat, wallet: flat, seashell: small, pebble: small, leaf: flat };

/** Ben sells two seats for the same show. Leave the ticket for the bus
 * and ordinary museum admission alone. */
function cinemaTickets(M: Maker) {
  for (const i of [0, 1]) {
    const face = M.print(640, 280, (g, w, h) => {
      const ink = "#532f25";
      g.fillStyle = "#f4ce69"; g.fillRect(0, 0, w, h);
      g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(14, 14, w - 28, h - 28);
      g.fillStyle = "#963d31"; g.fillRect(26, 26, 446, 54);
      text(g, "MAPLE HARBOR MUSEUM", 248, 54, 412, 32, "#fff5d5", TALL);
      text(g, "7:00 PM", 248, 144, 410, 92, ink, SERIF);
      text(g, "CINEMA  ·  ADMIT ONE", 248, 222, 412, 36, ink, TALL);
      g.setLineDash([9, 7]); g.beginPath(); g.moveTo(486, 16); g.lineTo(486, h - 16); g.stroke();
      g.translate(554, h / 2); g.rotate(-Math.PI / 2);
      text(g, "No. 048" + (2 + i), 0, -22, 206, 40, "#963d31", TALL);
      bars(g, -98, 8, 196, 44);
    });
    M.sheet(0.114, 0.050, face, { x: 0.009 + 0.002 * i, low: 0.027 - 0.017 * i, y: 0.006 - 0.012 * i, bow: 0.001, back: "#e5ba58" });
  }
}

/** The keeper's own sketch on yellow paper. */
function lighthouseNote(M: Maker) {
  M.sheet(0.09, 0.09, M.print(512, 512, (g, w, h) => {
    g.fillStyle = "#fbe389"; g.fillRect(0, 0, w, h);
    g.strokeStyle = g.fillStyle = "#29465b"; g.lineWidth = 5; g.lineJoin = g.lineCap = "round";
    const line = (...points: P2[]) => { g.beginPath(); for (const [x, y] of points) g.lineTo(x, y); g.stroke(); };
    line([38, 365], [132, 338], [186, 344], [261, 319], [364, 350], [428, 361], [474, 362]);
    line([198, 338], [221, 148], [291, 147], [318, 336]);
    line([206, 145], [306, 147]); g.strokeRect(229, 98, 53, 47);
    line([212, 98], [257, 65], [298, 98], [212, 98]); g.fill();
    g.fillRect(247, 110, 17, 26); g.fillRect(248, 189, 14, 25); g.fillRect(245, 276, 24, 46);
    line([87, 67], [211, 115]); line([74, 164], [209, 129]); line([302, 123], [427, 87]);
    line([82, 254], [106, 266], [121, 251]); line([371, 205], [390, 212], [411, 199]);
    text(g, "Maple Harbor", w / 2, 426, 420, 53, "#29465b", SERIF);
  }), { bow: 0.003, back: "#eed069" });
}

const MAKE: Record<Kind, (M: Maker, G: Gift) => void> = {
  slate_pebble(M) {
    // Smooth from the tide, but still thin across the grain. A vein runs
    // through the stone, so its two ends match on the underside.
    const g = new THREE.SphereGeometry(1, 36, 24), p = g.getAttribute("position");
    const colours = [], slate = new THREE.Color("#59656e"), quartz = new THREE.Color("#e5dbc6");
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + 0.06 * Math.sin(4 * y + z) + 0.05 * Math.sin(5 * z - x);
      const line = y - 0.28 * z + 0.05 * Math.sin(z * 6 + x);
      const band = Math.max(0, 1 - Math.abs(line - 0.32) * 9);
      const grain = 0.92 + 0.11 * Math.sin(x * 29 + y * 4) + 0.04 * Math.cos(z * 33);
      colours.push(...slate.clone().multiplyScalar(grain).lerp(quartz, band * 0.78).toArray());
      p.setXYZ(i, 0.011 * x * (1.24 - 0.24 * x * x), 0.022 * y * k, 0.029 * z * k);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    g.computeVertexNormals();
    M.add(g, M.mat("#ffffff", { vertexColors: true, roughness: 0.42 }), 0.020, 0, 0.016);
  },
  oak_leaf(M) {
    // Half-widths in mm along a golden white-oak leaf. Each lobe has
    // its own vein, rising from the midrib towards the edge.
    const widths = [0, 7, 11, 12, 9, 8, 15, 20, 19, 13, 11, 21, 26, 25, 16, 13, 23, 28, 27, 21, 14, 14, 21, 22, 19, 11, 9, 12, 11, 8, 0];
    const g = new THREE.BufferGeometry(), positions: number[] = [], colours: number[] = [], indices: number[] = [];
    const gold = new THREE.Color("#edac32"), russet = new THREE.Color("#a54318");
    for (let i = 0; i < widths.length; i++) {
      const t = i / (widths.length - 1), z = 0.003 + t * 0.103;
      for (let j = -5; j <= 5; j++) {
        const s = j / 5, edge = Math.abs(s), y = widths[i] * s * 0.001;
        const x = 0.010 + 0.010 * Math.sin(2.8 * t) + Math.abs(y) * 0.24 + y * Math.sin(t * 12) * 0.13;
        positions.push(x, y, z + Math.abs(y) * 0.35 + y * 0.09);
        const vein = j === 0 || (i % 5 === 2 && edge < 1);
        colours.push(...gold.clone().lerp(russet, 0.12 + 0.53 * edge ** 2 + 0.11 * Math.sin(t * 37 + s)).multiplyScalar(vein ? 1.28 : 0.94).toArray());
        if (i && j > -5) {
          const a = positions.length / 3 - 1;
          if (i > 1) indices.push(a - 12, a - 11, a);
          if (i < widths.length - 1) indices.push(a - 12, a, a - 1);
        }
      }
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    g.setIndex(indices); g.computeVertexNormals();
    M.add(g, M.mat("#ffffff", { vertexColors: true, side: THREE.DoubleSide, roughness: 0.72 }));
    M.tube([[0.009, -0.003, -0.026], [0.010, 0, 0.003], [0.017, 0, 0.031], [0.020, 0, 0.060]], 0.0009, M.mat("#925326"), 12);
  },
  cue_chalk(M) {
    // A paper sleeve and a powdery top worn hollow by the cue tip.
    const block = new THREE.BoxGeometry(0.026, 0.028, 0.028, 1, 12, 12);
    const p = block.getAttribute("position"), colours = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const dent = x > 0 ? Math.max(0, 1 - (y * y + z * z) / 0.000075) : 0;
      p.setX(i, x - 0.005 * dent);
      const k = 1 - 0.58 * dent;
      colours.push(k, k, k);
    }
    block.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
    block.computeVertexNormals();
    M.add(block, M.mat("#75bde6", { vertexColors: true, roughness: 1 }), 0.022, 0, 0.015);
    M.add(new THREE.BoxGeometry(0.020, 0.0285, 0.0285), M.mat("#204978"), 0.0185, 0, 0.015);
    M.add(new THREE.BoxGeometry(0.0016, 0.0287, 0.0287), M.mat("#e5c874"), 0.027, 0, 0.015);
  },
  passport_stamp(M) { // (open at the page with the new stamp)
    M.add(new THREE.BoxGeometry(0.0024, 0.180, 0.127), M.mat("#16334f", { roughness: 0.55 }), 0.0072, 0, 0.055); const page = M.print(720, 512, (g, w, h) => { g.fillStyle = "#efe9da"; g.fillRect(0, 0, w, h); g.strokeStyle = "rgba(90,140,150,.35)"; g.lineWidth = 1.5; for (let i = 0; i < 46; i++) { g.beginPath(); for (let x = 0; x <= w; x += 12) g.lineTo(x, h * (i / 45) + 9 * Math.sin(x * 0.02 + i * 0.4)); g.stroke(); } g.fillStyle = "rgba(60,50,40,.22)"; g.fillRect(w / 2 - 3, 0, 6, h); g.save(); g.translate(w * 0.27, h * 0.45); g.rotate(-0.16); g.strokeStyle = "#a5303a"; g.lineWidth = 7; g.strokeRect(-130, -84, 260, 168); text(g, "MÉXICO", 0, -52, 220, 42, "#a5303a", TALL); text(g, "ENTRADA", 0, -4, 220, 46, "#a5303a", TALL); text(g, "PUERTO COLIBRÍ", 0, 48, 220, 32, "#a5303a", TALL); g.restore(); g.strokeStyle = "#2f5f86"; g.lineWidth = 6; g.beginPath(); g.arc(w * 0.75, h * 0.5, 82, 0, 7); g.stroke(); text(g, "180", w * 0.75, h * 0.46, 120, 64, "#2f5f86", TALL); text(g, "DÍAS", w * 0.75, h * 0.6, 120, 34, "#2f5f86", TALL); });
    for (const s of [-1, 1]) { const f = M.sheet(0.086, 0.120, page, { low: -0.005, y: s * 0.0435, x: 0.0092, bow: 0.0008 }), u = f.geometry.getAttribute("uv"); for (let i = 0; i < u.count; i++) u.setX(i, (s > 0 ? 0.5 : 0) + u.getX(i) * 0.5); } },
  boarding_pass(M) { M.sheet(0.150, 0.066, M.print(900, 396, (g, w, h) => { g.fillStyle = "#fbf8ef"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f6f7a"; g.fillRect(0, 0, w, h * 0.2); g.textAlign = "left"; text(g, "AEROCOLIBRÍ", 30, h * 0.105, 360, 46, "#fff", TALL); text(g, "PASE DE ABORDAR", 470, h * 0.105, 300, 34, "#fff", TALL); text(g, "PCB", 40, h * 0.42, 190, 104, "#16334f", TALL); text(g, "→", 245, h * 0.42, 80, 70, "#c6503c"); text(g, "MEX", 340, h * 0.42, 190, 104, "#16334f", TALL); text(g, "PUERTA 4 · ASIENTO 12A", 40, h * 0.68, 520, 40, "#2b2b2b"); text(g, "ABORDAJE 17:20", 40, h * 0.85, 420, 34, "#6b6b6b"); g.setLineDash([9, 9]); g.strokeStyle = "#999"; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.72, h * 0.2); g.lineTo(w * 0.72, h); g.stroke(); bars(g, w * 0.76, h * 0.3, w * 0.2, h * 0.4); text(g, "12A", w * 0.78, h * 0.85, 160, 56, "#16334f", TALL); }), { bow: 0.0012 }); },
  baggage_tag(M) { M.sheet(0.135, 0.048, M.print(720, 256, (g, w, h) => { g.fillStyle = "#fdfbf4"; g.fillRect(0, 0, w, h); g.fillStyle = "#e0752a"; g.fillRect(0, 0, w * 0.2, h); g.fillStyle = "#fdfbf4"; g.beginPath(); g.arc(w * 0.1, h / 2, 26, 0, 7); g.fill(); g.textAlign = "left"; text(g, "PCB", w * 0.24, h * 0.32, 240, 104, "#1c1c1e", TALL); text(g, "EQUIPAJE · 1 PIEZA", w * 0.24, h * 0.72, 300, 32, "#444"); bars(g, w * 0.68, h * 0.14, w * 0.28, h * 0.72); }), { bow: 0.004 }); },
  ticket(M) {
    if (useStore.getState().conv.sitId === "x09-box-office") return cinemaTickets(M);
    M.sheet(0.118, 0.052, M.print(720, 318, (g, w, h) => { g.fillStyle = "#edc25a"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8a5a22"; g.lineWidth = 6; g.strokeRect(18, 18, w - 36, h - 36); text(g, "BOLETO", w * 0.4, h * 0.34, w * 0.6, 92, "#7a3a1c", TALL); text(g, "ADMITE UNO", w * 0.4, h * 0.62, w * 0.5, 40, "#7a3a1c", TALL); text(g, "Puerto Colibrí", w * 0.4, h * 0.8, w * 0.5, 34, "#7a3a1c", SERIF); g.setLineDash([10, 8]); g.beginPath(); g.moveTo(w * 0.77, 18); g.lineTo(w * 0.77, h - 18); g.stroke(); g.save(); g.translate(w * 0.88, h / 2); g.rotate(-Math.PI / 2); text(g, "Nº 0482", 0, 0, h * 0.8, 44, "#a5303a", TALL); g.restore(); }), { bow: 0.002, back: "#e3bb5c" }); },
  room_key(M) { const b = M.mat("#b98d3f", { metalness: 0.9, roughness: 0.32 }); key(M, b, 0.022, 0.012, -0.5); M.tube([[0.010, 0.012, 0.020], [0.016, 0.004, 0.026], [0.012, -0.008, 0.030], [0.008, 0.002, 0.024], [0.010, 0.012, 0.020]], 0.0009, b, 30); const w = M.add(new THREE.CylinderGeometry(0.018, 0.018, 0.008, 28).rotateZ(Math.PI / 2), M.mat("#7a4a2c", { roughness: 0.5 }), 0.013, -0.022, 0.040); void w; M.add(new THREE.CircleGeometry(0.0165, 28).rotateY(Math.PI / 2), M.mat("#ffffff", { map: M.print(128, 128, (g, w2, h) => { g.fillStyle = "#7a4a2c"; g.fillRect(0, 0, w2, h); text(g, "12", w2 / 2, h * 0.54, 90, 78, "#f0dcae", SERIF); }), roughness: 0.5 }), 0.0172, -0.022, 0.040); },
  home_key(M) { const s = M.mat("#b9bec2", { metalness: 0.9, roughness: 0.28 }); key(M, s, 0.024, 0.014, -0.35); key(M, M.mat("#c39550", { metalness: 0.9, roughness: 0.3 }), 0.024, 0.008, 0.25, false); M.add(new THREE.TorusGeometry(0.0125, 0.0010, 8, 36).rotateY(Math.PI / 2), s, 0.011, 0.010, 0.014); M.add(new THREE.BoxGeometry(0.004, 0.022, 0.034), M.mat("#1f6f7a", { roughness: 0.5 }), 0.011, -0.018, 0.016); },
  car_key(M) { const b = M.add(new THREE.CapsuleGeometry(0.017, 0.030, 8, 20).rotateX(Math.PI / 2).scale(0.42, 1, 1), M.mat("#17191c", { roughness: 0.4 }), 0.016, 0, 0.018); void b; for (const [z, c] of [[0.008, "#3b4046"], [0.024, "#a5303a"]] as const) M.add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.002, 20).rotateZ(Math.PI / 2), M.mat(c, { roughness: 0.5 }), 0.0235, 0, z); const k = key(M, M.mat("#b9bec2", { metalness: 0.9, roughness: 0.28 }), 0.034, 0, Math.PI, false); k.position.x = 0.015; M.add(new THREE.TorusGeometry(0.011, 0.001, 8, 30), M.mat("#b9bec2", { metalness: 0.9, roughness: 0.3 }), 0.016, 0, -0.026); },
  map(M) { const p = M.print(900, 600, (g, w, h) => { g.fillStyle = "#f0e6cc"; g.fillRect(0, 0, w, h); g.fillStyle = "#7fb9c0"; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 20) g.lineTo(x, h * 0.27 + 16 * Math.sin(x * 0.012)); g.lineTo(w, 0); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 16; for (const [a, b, c, d] of [[0, 0.45, 1, 0.42], [0, 0.72, 1, 0.74], [0.2, 0.3, 0.22, 1], [0.48, 0.3, 0.5, 1], [0.78, 0.3, 0.76, 1]]) { g.beginPath(); g.moveTo(a * w, b * h); g.lineTo(c * w, d * h); g.stroke(); } const C = ["#d9a05f", "#c6785a", "#8fae7c", "#d8c08a", "#a9897c"]; for (let i = 0; i < 38; i++) { const x = ((i * 137) % 97) / 97, y = 0.33 + (((i * 61) % 83) / 83) * 0.6; g.fillStyle = C[i % 5]; g.fillRect(x * w, y * h, 34 + (i % 4) * 9, 24 + (i % 3) * 8); } g.strokeStyle = "#c6382c"; g.setLineDash([14, 10]); g.lineWidth = 7; g.beginPath(); g.moveTo(w * 0.24, h * 0.92); g.lineTo(w * 0.24, h * 0.73); g.lineTo(w * 0.62, h * 0.73); g.lineTo(w * 0.64, h * 0.46); g.stroke(); g.fillStyle = "#c6382c"; g.beginPath(); g.arc(w * 0.64, h * 0.45, 16, 0, 7); g.fill(); text(g, "PUERTO COLIBRÍ", w * 0.5, h * 0.11, w * 0.6, 62, "#16334f", TALL); g.fillStyle = "rgba(90,70,40,.18)"; for (const x of [1 / 3, 2 / 3]) g.fillRect(w * x - 3, 0, 6, h); }); const g0 = M.sheet(0.215, 0.150, p, { bow: 0.001, low: -0.03 }), fold = (o: THREE.Mesh) => { const a = o.geometry.getAttribute("position"); for (let i = 0; i < a.count; i++) { const y = a.getY(i) / 0.215 * 3, s = Math.abs((((y + 1.5) % 2) + 2) % 2 - 1); a.setX(i, a.getX(i) + s * 0.010); } o.geometry.computeVertexNormals(); }; fold(g0); fold(M.root.children.at(-1) as THREE.Mesh); },
  cold_coconut(M, G) { const s = G.large ? 1.14 : 1, r = 0.074 * s, x = 0.012 + r * 0.92, prof: P2[] = [[0, -r * 0.94], [r * 0.45, -r * 0.90], [r * 0.80, -r * 0.60], [r, -r * 0.05], [r * 0.95, r * 0.38], [r * 0.74, r * 0.66]]; const shell = M.turned(prof, M.mat("#6f9a3f", { roughness: 0.42 }), x, -0.035, -0.01); { const g = shell.geometry, p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.035 * Math.cos(a * 3) + 0.012 * Math.cos(a * 5 + 1); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); }
    M.turned([[r * 0.75, r * 0.655], [r * 0.56, r * 0.74], [r * 0.36, r * 0.755]], M.mat("#e8d3a2", { roughness: 0.8 }), x, -0.035, -0.01); M.turned([[r * 0.37, r * 0.756], [r * 0.33, r * 0.70], [r * 0.34, r * 0.40]], M.mat("#fbf7ea", { roughness: 0.4, side: THREE.DoubleSide }), x, -0.035, -0.01); M.turned([[0, r * 0.52], [r * 0.335, r * 0.52]], M.mat("#cfd3b8", { roughness: 0.06 }), x, -0.035, -0.01); if (G.straw) M.tube([[x - 0.004, -0.035 + r * 0.5, -0.01], [x + 0.006, r * 1.3, -0.006], [x + 0.012, r * 1.62, 0.004], [x + 0.022, r * 1.80, 0.022]], 0.0036, M.mat("#d8326f", { roughness: 0.35 })); },
  coffee_cup(M) { const x = 0.042; M.turned([[0, -0.050], [0.0275, -0.050], [0.0285, -0.047], [0.0400, 0.056], [0.0412, 0.058], [0.0412, 0.061]], M.mat("#f6f1e6", { roughness: 0.55 }), x, 0, 0.004); M.turned([[0.0318, -0.022], [0.0330, -0.022], [0.0378, 0.026], [0.0366, 0.026]], M.mat("#a9794a", { roughness: 0.9 }), x, 0, 0.004); M.turned([[0.0418, 0.058], [0.0424, 0.0625], [0.0395, 0.066], [0.0385, 0.071], [0.034, 0.072], [0.033, 0.069], [0, 0.069]], M.mat("#2d211b", { roughness: 0.35 }), x, 0, 0.004); },
  receipt(M) { M.sheet(0.056, 0.150, M.print(270, 720, (g, w, h) => { g.fillStyle = "#fcfaf4"; g.fillRect(0, 0, w, h); text(g, "PUERTO COLIBRÍ", w / 2, 40, w * 0.86, 30, "#222", TALL); text(g, "NOTA DE VENTA", w / 2, 78, w * 0.7, 22, "#444"); for (let i = 0; i < 9; i++) { g.fillStyle = "#6a6a6a"; g.fillRect(24, 122 + i * 34, 90 + ((i * 37) % 60), 9); g.fillRect(w - 66, 122 + i * 34, 42, 9); } g.fillStyle = "#222"; g.fillRect(24, 440, w - 48, 3); g.textAlign = "left"; text(g, "TOTAL", 24, 480, 100, 34, "#111", TALL); g.textAlign = "right"; text(g, "$ 184.00", w - 24, 480, 130, 34, "#111", TALL); g.textAlign = "center"; text(g, "¡Gracias por su visita!", w / 2, 552, w * 0.84, 24, "#333", SERIF); bars(g, 44, 596, w - 88, 80); }), { bow: 0.005, back: "#f3f0e8" }); },
  shopping_bag(M) { const w = 0.24, d = 0.11, h = 0.27, t = -0.13, k = M.print(480, 540, (g, W, H) => { g.fillStyle = "#c69a68"; g.fillRect(0, 0, W, H); for (let i = 0; i < 700; i++) { g.fillStyle = i % 2 ? "rgba(110,70,30,.06)" : "rgba(255,235,200,.07)"; g.fillRect((i * 173) % W, (i * 311) % H, 14, 1.5); } g.strokeStyle = "#1f6f7a"; g.lineWidth = 7; g.beginPath(); g.arc(W / 2, H * 0.42, 86, 0, 7); g.stroke(); text(g, "Colibrí", W / 2, H * 0.43, 140, 58, "#1f6f7a", HAND); text(g, "GRACIAS", W / 2, H * 0.68, 220, 44, "#1f6f7a", TALL); }), face = M.mat("#ffffff", { map: k, roughness: 0.85, side: THREE.DoubleSide }), side = M.mat("#b88c5b", { roughness: 0.88, side: THREE.DoubleSide }), N = 8;
    const panel = (a: [number, number], b: [number, number], m: THREE.Material, dent: number) => { const g = new THREE.PlaneGeometry(1, 1, N, N), p = g.getAttribute("position"), nx = b[1] - a[1], nz = a[0] - b[0], l = Math.hypot(nx, nz); for (let i = 0; i < p.count; i++) { const s = p.getX(i) + 0.5, y = p.getY(i) + 0.5, e = dent * Math.sin(Math.PI * s) * (0.35 + 0.65 * y) * (1 + 0.4 * Math.sin(y * 9 + a[0] * 30)), wide = 1 + 0.03 * (1 - y); p.setXYZ(i, (a[0] + (b[0] - a[0]) * s) * wide - (nx / l) * e, t - h + y * h, (a[1] + (b[1] - a[1]) * s) * wide - (nz / l) * e); } g.computeVertexNormals(); M.add(g, m); }; const X = d / 2, Z = w / 2; panel([X, Z], [X, -Z], face, 0.006); panel([-X, -Z], [-X, Z], face, 0.006); panel([X, -Z], [-X, -Z], side, 0.020); panel([-X, Z], [X, Z], side, 0.020); M.add(new THREE.PlaneGeometry(d * 1.03, w * 1.03).rotateX(Math.PI / 2), side, 0, t - h, 0);
    for (const s of [-1, 1]) M.tube([[s * X * 0.94, t - 0.02, -0.045], [s * 0.030, t + 0.06, -0.040], [s * 0.006, -0.012, -0.022], [s * 0.004, -0.006, 0], [s * 0.006, -0.012, 0.022], [s * 0.030, t + 0.06, 0.040], [s * X * 0.94, t - 0.02, 0.045]], 0.0026, M.mat("#8a5f3a", { roughness: 0.9 }), 40); },
  business_card(M) { M.sheet(0.090, 0.054, M.print(600, 360, (g, w, h) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, w, h); g.fillStyle = "#16334f"; g.fillRect(0, 0, w * 0.045, h); g.textAlign = "left"; text(g, "LÍNEA CLARA", w * 0.12, h * 0.26, w * 0.7, 62, "#16334f", TALL); text(g, "Sofía Lara Cruz", w * 0.12, h * 0.52, w * 0.6, 40, "#333", SERIF); text(g, "Av. Colibrí 52 · Puerto Colibrí", w * 0.12, h * 0.74, w * 0.72, 28, "#666"); }), { rough: 0.55, t: 0.0008 }); },
  badge(M) { M.add(new THREE.BoxGeometry(0.0022, 0.062, 0.094), M.mat("#1f6f7a", { roughness: 0.35 }), 0.0080, 0, 0.048); M.sheet(0.058, 0.090, M.print(384, 600, (g, w, h) => { g.fillStyle = "#fbf8f0"; g.fillRect(0, 0, w, h); g.fillStyle = "#1f6f7a"; g.fillRect(0, 0, w, h * 0.2); text(g, "LÍNEA CLARA", w / 2, h * 0.11, w * 0.84, 54, "#fff", TALL); g.fillStyle = "#cfe0dc"; g.fillRect(w * 0.27, h * 0.26, w * 0.46, h * 0.34); g.fillStyle = "#5f7f86"; g.beginPath(); g.arc(w / 2, h * 0.38, w * 0.1, 0, 7); g.fill(); g.beginPath(); g.ellipse(w / 2, h * 0.6, w * 0.19, h * 0.11, 0, Math.PI, 0); g.fill(); text(g, "PERSONAL", w / 2, h * 0.7, w * 0.7, 50, "#16334f", TALL); bars(g, w * 0.2, h * 0.8, w * 0.6, h * 0.12); }), { x: 0.0094, low: 0.003, rough: 0.25 }); M.tube([[0.008, 0, 0], [0.012, 0.010, -0.03], [0.006, 0.02, -0.055], [0.0, 0.0, -0.075]], 0.0028, M.mat("#16334f", { roughness: 0.8 })); },
  note(M) {
    const sit = useStore.getState().conv.sitId;
    if (sit === "x05-lighthouse-keeper") return lighthouseNote(M);
    // Repeat the safety reminder Maren gives at the surf school.
    const lines = sit === "x04-surf" ? ["Stay inside", "the buoys!", "Maren"] : ["No olvidar:", "mañana, 10:30", "¡con calma!"];
    M.sheet(0.090, 0.090, M.print(512, 512, (g, w, h) => { g.fillStyle = "#f7dc74"; g.fillRect(0, 0, w, h); const q3 = g.createLinearGradient(0, 0, 0, h); q3.addColorStop(0, "rgba(160,120,20,.16)"); q3.addColorStop(0.3, "rgba(255,255,255,.08)"); g.fillStyle = q3; g.fillRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate(-0.04); text(g, lines[0], 0, -130, w * 0.7, 60, "#3a4a7a", HAND, ""); text(g, lines[1], 0, -30, w * 0.8, 66, "#3a4a7a", HAND, ""); text(g, lines[2], 0, 80, w * 0.66, 60, "#3a4a7a", HAND, ""); g.strokeStyle = "#3a4a7a"; g.lineWidth = 5; g.beginPath(); g.moveTo(-140, 130); g.quadraticCurveTo(0, 150, 150, 122); g.stroke(); g.restore(); }), { bow: 0.0035, back: "#eed069" }); },
  flower(M) { const st = M.mat("#3f7a3a", { roughness: 0.6 }); M.tube([[0.020, -0.12, 0.004], [0.018, -0.02, 0.002], [0.024, 0.08, 0.006], [0.034, 0.15, 0.014]], 0.0022, st); for (const [y, a] of [[0.03, 0.6], [0.075, 3.4]]) { const l = new THREE.SphereGeometry(0.022, 14, 8).scale(1, 0.12, 0.45).translate(0.022, 0, 0).rotateZ(0.5).rotateY(a); M.add(l, st, 0.021, y, 0.004); } const red = M.mat("#c8263a", { roughness: 0.55, side: THREE.DoubleSide }), c = new THREE.Vector3(0.036, 0.158, 0.015); for (let i = 0; i < 5; i++) { const g = new THREE.SphereGeometry(0.030, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42).scale(0.72, 0.42, 1).rotateX(1.05).translate(0, 0.010, 0.026).rotateY((i / 5) * Math.PI * 2); M.add(g, red, c.x, c.y, c.z); } M.tube([[c.x, c.y, c.z], [c.x + 0.004, c.y + 0.026, c.z + 0.004], [c.x + 0.010, c.y + 0.046, c.z + 0.010]], 0.0016, M.mat("#e9b23a", { roughness: 0.6 })); M.add(new THREE.SphereGeometry(0.0045, 12, 8), M.mat("#f0c24a", { roughness: 0.8 }), c.x + 0.010, c.y + 0.046, c.z + 0.010); },
  loteria_card(M) { M.sheet(0.076, 0.112, M.print(440, 648, (g, w, h) => { g.fillStyle = "#f6ead0"; g.fillRect(0, 0, w, h); g.strokeStyle = "#b3281f"; g.lineWidth = 12; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = "#8fc0c4"; g.fillRect(36, 70, w - 72, h - 170); g.fillStyle = "#e6b04a"; g.beginPath(); g.arc(w / 2, h * 0.45, 92, 0, 7); g.fill(); g.strokeStyle = "#d98a2a"; g.lineWidth = 12; for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * 106, h * 0.45 + Math.sin(a) * 106); g.lineTo(w / 2 + Math.cos(a) * (i % 2 ? 132 : 150), h * 0.45 + Math.sin(a) * (i % 2 ? 132 : 150)); g.stroke(); } g.fillStyle = "#7a3a1c"; for (const s of [-1, 1]) { g.beginPath(); g.arc(w / 2 + s * 32, h * 0.43, 9, 0, 7); g.fill(); } g.strokeStyle = "#7a3a1c"; g.lineWidth = 8; g.beginPath(); g.arc(w / 2, h * 0.45, 48, 0.5, 2.64); g.stroke(); g.textAlign = "left"; text(g, "46", 40, 46, 70, 44, "#b3281f", TALL); g.textAlign = "center"; text(g, "EL SOL", w / 2, h * 0.9, w * 0.7, 62, "#2b2622", TALL); }), { rough: 0.5, back: "#a5303a", t: 0.0007 }); },
  balloon(M) { const r = M.mat("#cf2f3c", { roughness: 0.16, envMapIntensity: 1.3 }); M.tube([[0.004, -0.02, 0], [0.010, 0.10, 0.012], [0.0, 0.26, -0.004], [0.006, 0.42, 0]], 0.0008, M.mat("#efe9dc", { roughness: 0.8 }), 40); M.turned([[0.001, 0.412], [0.007, 0.415], [0.003, 0.424], [0.010, 0.436], [0.055, 0.480], [0.098, 0.545], [0.112, 0.610], [0.098, 0.672], [0.060, 0.712], [0, 0.726]], r, 0.006, 0, 0); },
  water_bottle(M) { const x = 0.045; M.turned([[0, -0.090], [0.033, -0.090], [0.036, -0.086], [0.036, 0.075], [0.033, 0.088], [0.022, 0.100], [0.022, 0.104]], M.mat("#1f7f86", { roughness: 0.38, metalness: 0.35 }), x, 0, 0.002); M.turned([[0.0364, -0.055], [0.0364, -0.047]], M.mat("#c9d2d4", { metalness: 0.8, roughness: 0.3 }), x, 0, 0.002); M.turned([[0.024, 0.103], [0.0245, 0.106], [0.0245, 0.126], [0.021, 0.130], [0, 0.130]], M.mat("#1b2b36", { roughness: 0.4 }), x, 0, 0.002); },
  prescription(M) { M.sheet(0.110, 0.150, M.print(660, 900, (g, w, h) => { g.fillStyle = "#fdfcf6"; g.fillRect(0, 0, w, h); g.fillStyle = "#2f7a55"; g.fillRect(40, 44, 72, 22); g.fillRect(65, 19, 22, 72); g.textAlign = "left"; text(g, "Dr. Ernesto Fuentes Rivas", 140, 42, 460, 36, "#234", SERIF); text(g, "RECETA MÉDICA", 140, 84, 300, 30, "#2f7a55", TALL); g.fillStyle = "#2f7a55"; g.fillRect(40, 122, w - 80, 4); const L = ["Paracetamol 500 mg", "1 tableta cada 8 horas,", "por 3 días", "", "Mucha agua y descanso"]; L.forEach((t, i) => { if (t) text(g, t, 60, 200 + i * 72, w - 130, 44, "#2f3f7a", HAND, ""); }); g.strokeStyle = "#2f3f7a"; g.lineWidth = 5; g.beginPath(); g.moveTo(330, 760); g.bezierCurveTo(380, 680, 400, 820, 450, 740); g.bezierCurveTo(480, 700, 520, 800, 590, 730); g.stroke(); g.fillStyle = "#888"; g.fillRect(320, 800, 280, 3); }), { bow: 0.003, back: "#f3f1e9" }); },
  wallet(M) { const l = M.mat("#6d4128", { roughness: 0.5 }), l2 = M.mat("#5a3420", { roughness: 0.55 }), box = (w: number, h: number, d: number) => { const g = new THREE.BoxGeometry(w, h, d, 2, 6, 6), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h * 2, z = p.getZ(i) / d * 2, k = 1 - 0.28 * Math.max(Math.abs(y), Math.abs(z)) ** 6; p.setX(i, p.getX(i) * k); } g.computeVertexNormals(); return g; }; M.add(box(0.008, 0.090, 0.108), l, 0.011, 0, 0.040); M.add(box(0.008, 0.090, 0.108), l2, 0.0192, 0, 0.040); M.add(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 18).rotateZ(Math.PI / 2), M.mat("#c39550", { metalness: 0.9, roughness: 0.3 }), 0.0242, -0.032, 0.040); },
  seashell(M) { const m = M.mat("#fff4ea", { roughness: 0.3 }), n = 9, g = new THREE.BufferGeometry(), P: number[] = [], ix: number[] = []; for (let i = 0; i <= n * 6; i++) { const t = i / (n * 6), a = -1.25 + 2.5 * t, rib = 1 + 0.05 * Math.cos(t * n * 2 * Math.PI); for (let j = 0; j <= 12; j++) { const s = j / 12, r = 0.050 * s * rib * (1 - 0.10 * a * a), h = 0.016 * Math.sin(Math.min(1, s * 1.15) * Math.PI * 0.5) * (1 - 0.75 * s ** 3) * (1 + 0.16 * Math.cos(t * n * 2 * Math.PI) * s) * (1 - 0.25 * a * a); P.push(0.018 + h, Math.sin(a) * r, 0.002 + Math.cos(a) * r); if (i < n * 6 && j < 12) { const k = i * 13 + j; ix.push(k, k + 1, k + 13, k + 1, k + 14, k + 13); } } } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix); g.computeVertexNormals(); (m as THREE.MeshStandardMaterial).side = THREE.DoubleSide; const col: number[] = []; for (let i = 0; i < P.length; i += 3) { const s = Math.hypot(P[i + 1], P[i + 2]) / 0.050, b = 0.82 + 0.18 * Math.sin(s * 26); col.push(1, b * (0.62 + 0.38 * s), b * (0.55 + 0.45 * s)); } g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); (m as THREE.MeshStandardMaterial).vertexColors = true; M.add(g, m); },
  pebble(M) { const g = new THREE.SphereGeometry(0.024, 28, 18).scale(0.55, 0.85, 1.1), p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.05 * Math.sin(y * 130 + 1) + 0.04 * Math.sin(z * 90 + x * 160); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); M.add(g, M.mat("#6f8272", { roughness: 0.34 }), 0.022, 0, 0.016); },
  leaf(M) { const L = 0.13, W = 0.030, n = 20, g = new THREE.BufferGeometry(), P: number[] = [], C: number[] = [], ix: number[] = []; for (let i = 0; i <= n; i++) { const t = i / n, w = W * Math.sin(Math.PI * t ** 0.8) ** 0.8; for (let j = -3; j <= 3; j++) { const s = j / 3; P.push(0.010 + 0.006 * Math.abs(s) * (w / W) + 0.010 * Math.sin(t * 2.4) - 0.004, s * w, -0.02 + t * L); const v2 = j === 0 ? 1.5 : 0.82 + 0.22 * Math.sin(t * 46 + Math.abs(s) * 5); C.push(0.20 * v2, 0.46 * v2, 0.14 * v2); if (i < n && j < 3) { const k = i * 7 + j + 3; ix.push(k, k + 7, k + 1, k + 1, k + 7, k + 8); } } } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(ix); g.computeVertexNormals(); M.add(g, M.mat("#ffffff", { vertexColors: true, side: THREE.DoubleSide, roughness: 0.5 })); M.tube([[0.008, 0, -0.045], [0.007, 0, -0.03], [0.007, 0, -0.018]], 0.0013, M.mat("#6f8a3a")); },
};

export class Gifts {
  private now: Maker | null = null; private kind: KeepsakeKind | null = null; private since = 0; private t = 0; private last = 0;
  constructor(private hero: Hero, private tier: Tier) { const u = hero.update.bind(hero); hero.update = (...a: Parameters<Hero["update"]>) => { u(...a); this.after(); }; }
  /** Where it is, for a camera that looks at it. */
  at(out: THREE.Vector3) { return this.now ? this.now.root.localToWorld(out.set(0.05, 0.03, 0)) : null; }
  get on() { return !!this.now; }
  get ready() { return this.now?.root.children.some(o => o.layers.mask !== 0); }
  /** Before the learner moves: what they hold, and how. `free`: their hands are their own (not at a wheel, not swimming). */
  before(g: Gift | null, free: boolean) {
    const now = performance.now(), dt = Math.min(0.1, (now - this.last) / 1000), h = this.hero; this.last = now;
    // The street marks all cave frames as busy. The two cave rewards are
    // issued on foot and the game clears them on swimming or a zone change.
    const caveGift = g?.kind === "slate_pebble" || g?.kind === "oak_leaf";
    if (!g || (!free && !(caveGift && !h.over))) { if (this.now) { this.clear(); h.things = true; h.move.carry = null; } return; }
    if (g.kind !== this.kind || g.since !== this.since) { this.clear(); const M = new Maker(this.tier); MAKE[g.kind](M, g); this.now = M; this.kind = g.kind; this.since = g.since; this.t = 0; h.grip.add(M.root); }
    this.t += dt; const w = WAY[g.kind]; if (h.pose === "call" || h.pose === "phone") { this.now!.root.visible = false; h.things = true; if (h.pose === "call") h.move.carry = null; return; } this.now!.root.visible = true; h.things = false; const shown = !!w.pose && this.t < w.look && !h.chat; h.move.carry = (shown && w.show) || w.carry; if (shown) h.pose = w.pose; this.now!.root.position.x += ((shown ? w.out ?? 0 : 0) - this.now!.root.position.x) * (1 - Math.exp(-dt * 6)); if (this.t < 0.2) this.now!.root.position.x = w.out ?? 0; this.now!.root.scale.setScalar(Math.max(0.001, g.k) * Math.min(1, 0.3 + this.t * 3));
  }
  /** After it: a cup stays level, a bag hangs, a balloon pulls upwards. */
  private after() {
    const M = this.now, w = this.kind ? WAY[this.kind] : null; if (!M || !w) return; M.root.quaternion.identity(); if (!w.plumb) return; const p = M.root.parent!; p.updateWorldMatrix(true, false); p.getWorldQuaternion(q); v.copy(up).applyQuaternion(q2.copy(q).invert());
    if (this.kind === "shopping_bag" || this.kind === "balloon") { m4.extractRotation(this.hero.root.matrixWorld); q2.setFromRotationMatrix(m4); M.root.quaternion.copy(q).invert().multiply(q2); } else M.root.quaternion.setFromUnitVectors(up, v); M.root.updateMatrixWorld(true);
  }
  private clear() { this.now?.dispose(); this.now = null; this.kind = null; }
  dispose() { this.clear(); }
}
