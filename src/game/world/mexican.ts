// The pieces of a small Mexican Caribbean town that the Spanish edition's theme switches on outdoors (theme.ts,
// docs/es/TOWN.md tasks 1–5): the malecón, the palapas and the lanchas on the beach, the flat roofs with their
// parapets and tinacos, the window bars, the painted signs, the church, the street signs, the topes, the elote cart,
// the houses' walls and gates, the bougainvillea and the corner shop; and the last details: the mercado's crates, the
// diablito and the cargo tricycle, the Correos buzón, the backyard's barda, the cenote and the ruins. Maple Harbor
// never calls anything here.
// Everything solid is pushed as [geometry, colour] into one list that town.ts merges into a single vertex-coloured
// mesh, and every new sign is a cell of one texture (SignAtlas): the whole restyle costs a few draw calls.
import * as THREE from "three";
import { withoutGroundFaces } from "./surfaceGeometry";
import * as GROUNDS from "../cave/grounds";
import { surfboardParts } from "../surf/shapes";
import { boardPart, mergeBoardIds, type MergedBoard, type MergedBoards } from "../cutout";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { colourMerge, rand, roundRect, type Colliders } from "./util";
import { COCONUT_GREEN, coconutShell } from "./coconutShape";
import { boxTopBands, groundFace } from "./shapes";
import { HOTEL_POOL, hotelPoolBed, hotelPoolBounds, hotelPoolDeckPads, poolMotionPreference, POOL_CIRCLE, POOL_KIDS } from "./pool";
import { POOLS, FLOORS } from "../water";
import type { TianguisGoods, TownTheme } from "./theme";

export type Part = [THREE.BufferGeometry, THREE.ColorRepresentation];
type Face = "n" | "s" | "e" | "w";

const box = (w: number, h: number, d: number, x: number, y: number, z: number) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const cyl = (rt: number, rb: number, h: number, x: number, y: number, z: number, seg = 10) => new THREE.CylinderGeometry(rt, rb, h, seg).translate(x, y, z);
/** Geometry made round (0, 0) with its front towards +z, turned to `rot` and moved to (x, z). */
const place = (g: THREE.BufferGeometry, x: number, z: number, rot: number) => g.rotateY(rot).translate(x, 0, z);
/** The heading of a face's outward side (0: +z), as buildBuilding has it. */
const faceRot = (f: Face) => ({ n: Math.PI, s: 0, e: Math.PI / 2, w: -Math.PI / 2 })[f];
/** A collider over a rectangle made round (0, 0) (x0…x1 across, z0…z1 out) and placed like `place`. */
function blockRect(col: Colliders, x: number, z: number, rot: number, x0: number, x1: number, z0: number, z1: number, tag?: string) {
  const c = Math.cos(rot), s = Math.sin(rot);
  const pts = [[x0, z0], [x1, z0], [x0, z1], [x1, z1]].map(([lx, lz]) => [x + lx * c + lz * s, z - lx * s + lz * c]);
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  const [ax, bx, az, bz] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return col.addBox((ax + bx) / 2, (az + bz) / 2, bx - ax, bz - az, tag);
}

// ------------------------------------------------------------------------------------------------ the sign atlas

type Draw = (x: CanvasRenderingContext2D, w: number, h: number) => void;
const FONT = "'Nunito', 'Arial Rounded MT Bold', Arial, sans-serif";

/** Every new sign of the town drawn on one canvas, and every place it is shown as a quad of one mesh: one draw call
 *  however many signs. A cell is drawn once and can be shown in many places (the street names, ALTO, TOPE). */
export class SignAtlas {
  private cells = new Map<string, { draw: Draw; w: number; h: number; x0: number; y0: number }>();
  private quads: { key: string; w: number; h: number; m: THREE.Matrix4; board?: MergedBoard }[] = [];
  /** Shows sign `key` (drawn by `draw` on a pw × ph canvas the first time) as a w × h metre plane centred at
   *  (x, y, z), facing `rot` (0: +z); `back` puts it on the back too, for a blade read from both sides. */
  add(key: string, pw: number, ph: number, draw: Draw, w: number, h: number, x: number, y: number, z: number, rot: number, back = false, board?: MergedBoard) {
    if (!this.cells.has(key)) this.cells.set(key, { draw, w: pw, h: ph, x0: 0, y0: 0 });
    const m = new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z);
    this.quads.push({ key, w, h, m, board });
    if (back) {
      const o = new THREE.Vector3(0, 0, -0.012).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
      this.quads.push({ key, w, h, m: new THREE.Matrix4().makeRotationY(rot + Math.PI).setPosition(x + o.x, y, z + o.z), board });
    }
  }
  build(): THREE.Mesh | null { for (const w = this.painted(); ;) { const q = w.next(); if (q.done) return q.value; } }
  /** The same with a pause after each sign (town.ts, `townInParts`). */
  *painted(): Generator<void, THREE.Mesh | null> {
    if (!this.quads.length) return null;
    // rows of cells on a canvas 1024 wide, tallest first, 6 px apart (so the mipmaps don't bleed)
    const W = 1024, PAD = 6;
    const cells = [...this.cells.values()].sort((a, b) => b.h - a.h);
    let x = PAD, y = PAD, rowH = 0;
    for (const c of cells) {
      if (x + c.w + PAD > W) { x = PAD; y += rowH + PAD; rowH = 0; }
      c.x0 = x; c.y0 = y; x += c.w + PAD; rowH = Math.max(rowH, c.h);
    }
    const H = y + rowH + PAD;
    const cv = document.createElement("canvas");
    cv.width = W; cv.height = H;
    const ctx = cv.getContext("2d")!;
    for (const c of cells) {
      ctx.save(); ctx.translate(c.x0, c.y0);
      ctx.beginPath(); ctx.rect(0, 0, c.w, c.h); ctx.clip();
      c.draw(ctx, c.w, c.h);
      ctx.restore();
      yield;
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    // sharp at an angle too (three.js keeps it to what the graphics card can do)
    tex.anisotropy = 16;
    const geos = this.quads.map(({ key, w, h, m, board }) => {
      const c = this.cells.get(key)!;
      const g = new THREE.PlaneGeometry(w, h);
      const uv = g.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, (c.x0 + uv.getX(i) * c.w) / W, 1 - (c.y0 + (1 - uv.getY(i)) * c.h) / H);
      return boardPart(g.applyMatrix4(m), board);
    });
    const mesh = new THREE.Mesh(mergeGeometries(geos, false)!, new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.5, toneMapped: false }));
    mergeBoardIds(mesh.geometry, geos);
    for (const g of geos) g.dispose();
    mesh.name = "town-signs";
    // each board's place and size, for the dev tools (src/dev/signAudit.ts: is anything in front of its words?)
    mesh.userData.signQuads = this.quads.map(({ key, w, h, m }) => ({ key, w, h, m: m.toArray() }));
    return mesh;
  }
}

/** Text that fits: the biggest size up to `size` px with which `text` is at most `max` px wide. */
function fit(x: CanvasRenderingContext2D, text: string, size: number, max: number, font = FONT, weight = "800") {
  let s = size;
  x.font = `${weight} ${s}px ${font}`;
  let width = x.measureText(text).width;
  while (width > max && s > 8) {
    s -= 1;
    x.font = `${weight} ${s}px ${font}`;
    width = x.measureText(text).width;
  }
  return { size: s, width };
}

/** A street's name blade: white letters on blue with a white border, the kind of word ("Calle", "Av.") smaller. */
const drawBlade = (name: string): Draw => (x, w, h) => {
  x.fillStyle = "#1f4f8f"; roundRect(x, 2, 2, w - 4, h - 4, h * 0.14); x.fill();
  x.lineWidth = 4; x.strokeStyle = "#f4f1ea"; roundRect(x, 7, 7, w - 14, h - 14, h * 0.1); x.stroke();
  const [kind, ...rest] = name.split(" ");
  const main = rest.join(" ") || kind, small = rest.length ? kind : "";
  x.fillStyle = "#ffffff"; x.textBaseline = "middle";
  const sm = small ? fit(x, small, h * 0.3, w * 0.25, FONT, "700") : undefined;
  const smW = sm ? sm.width + 10 : 0;
  const { size: big, width: bigW } = fit(x, main, h * 0.56, w * 0.86 - smW);
  const x0 = (w - bigW - smW) / 2;
  if (sm) { x.font = `700 ${sm.size}px ${FONT}`; x.textAlign = "left"; x.fillText(small, x0, h / 2 + 2); }
  x.font = `800 ${big}px ${FONT}`; x.textAlign = "left"; x.fillText(main, x0 + smW, h / 2 + 2);
};

/** A hand-painted sign (a rótulo): a coloured board with a darker edge, the name in big outlined letters with a
 *  shadow, a smaller line under it, and little painted flowers in the corners. */
export const drawPainted = (title: string, sub: string, bg: string, fg: string, edge: string): Draw => (x, w, h) => {
  x.fillStyle = edge; roundRect(x, 0, 0, w, h, h * 0.12); x.fill();
  x.fillStyle = bg; roundRect(x, h * 0.06, h * 0.06, w - h * 0.12, h - h * 0.12, h * 0.1); x.fill();
  const ty = sub ? h * 0.42 : h * 0.52;
  // (the words clear of the flowers in the corners, on a short board too)
  const room = Math.min(w * 0.78, w - h * 0.86);
  const { size: s } = fit(x, title, h * (sub ? 0.46 : 0.58), room, "Georgia, 'Times New Roman', serif", "italic 900");
  x.textAlign = "center"; x.textBaseline = "middle";
  x.lineJoin = "round"; x.lineWidth = s * 0.16; x.strokeStyle = edge;
  x.fillStyle = edge; x.fillText(title, w / 2 + s * 0.06, ty + s * 0.06);
  x.strokeText(title, w / 2, ty);
  x.fillStyle = fg; x.fillText(title, w / 2, ty);
  if (sub) {
    const { size: ss } = fit(x, sub, h * 0.2, room, FONT, "800");
    // (in the edge's colour on a light board, the letters' on a dark one)
    x.font = `800 ${ss}px ${FONT}`; x.fillStyle = luma(bg) < 0.45 ? fg : edge; x.fillText(sub, w / 2, h * 0.8);
  }
  for (const [px, py] of [[h * 0.32, h * 0.32], [w - h * 0.32, h * 0.32], [h * 0.32, h * 0.68], [w - h * 0.32, h * 0.68]]) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      x.fillStyle = fg; x.beginPath(); x.arc(px + Math.cos(a) * h * 0.06, py + Math.sin(a) * h * 0.06, h * 0.045, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = edge; x.beginPath(); x.arc(px, py, h * 0.035, 0, Math.PI * 2); x.fill();
  }
};

/** A painted board read from across the street (a cart's, a stall's, a kiosk's): the words in heavy upright letters,
 *  on one line or two (whichever comes out bigger; a name with a "·" breaks there), and no outline or shadow round them
 *  (at a distance drawPainted's outlined script closes the letters up: it reads only on a shop's big board), a smaller
 *  line under them, and a painted flower at each end where there is room. */
const drawBoard = (title: string, sub: string, bg: string, fg: string, edge: string): Draw => (x, w, h) => {
  const b = Math.min(w, h) * 0.06;
  x.fillStyle = edge; roundRect(x, 0, 0, w, h, h * 0.12); x.fill();
  x.fillStyle = bg; roundRect(x, b, b, w - 2 * b, h - 2 * b, h * 0.1); x.fill();
  x.textAlign = "center"; x.textBaseline = "middle";
  const subH = sub ? h * 0.25 : 0, room = h - 2 * b - subH - h * 0.06, maxW = w - 2 * b - h * 0.14;
  const words = title.split(" · ").length === 2 ? [title.split(" · ")] : [];
  const ws = title.split(" ");
  if (!words.length) for (let k = 1; k < ws.length; k++) words.push([ws.slice(0, k).join(" "), ws.slice(k).join(" ")]);
  let rows = [title], size = 0, wide = Infinity;
  for (const r of [[title], ...words]) {
    let s = Math.floor((room / r.length) * (r.length > 1 ? 0.86 : 0.74));
    if (s < size) continue;
    const widest = () => Math.max(...r.map((t) => x.measureText(t).width));
    x.font = `900 ${s}px ${FONT}`;
    let width = widest();
    while (width > maxW && s > 8 && s > size) {
      s -= 1;
      x.font = `900 ${s}px ${FONT}`;
      width = widest();
    }
    // At the floor the scan accepts even an overflowing row. Above it, further steps would lose on size.
    if (width > maxW && s > 8) continue;
    if (s > size || (s === size && width < wide)) { rows = r; size = s; wide = width; }
  }
  const top = b + h * 0.03, mid = top + room / 2;
  x.font = `900 ${size}px ${FONT}`; x.fillStyle = fg;
  rows.forEach((r, i) => x.fillText(r, w / 2, mid + (i - (rows.length - 1) / 2) * size * 1.04 + size * 0.04));
  if (sub) {
    const { size: ss } = fit(x, sub, subH * 0.84, maxW, FONT, "800");
    x.font = `800 ${ss}px ${FONT}`; x.fillStyle = luma(bg) < 0.45 ? fg : edge;
    x.fillText(sub, w / 2, h - b - subH / 2 - h * 0.02);
  }
  // a flower at each end, beside the words, where they leave room for one
  const r0 = Math.min(h * 0.07, ((w - wide) / 2 - b - 6) / 3.2);
  if (r0 > h * 0.035) for (const px of [b + 3 + r0 * 1.6, w - b - 3 - r0 * 1.6]) {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      x.fillStyle = fg; x.beginPath(); x.arc(px + Math.cos(a) * r0 * 0.9, mid + Math.sin(a) * r0 * 0.9, r0 * 0.68, 0, Math.PI * 2); x.fill();
    }
    x.fillStyle = edge; x.beginPath(); x.arc(px, mid, r0 * 0.5, 0, Math.PI * 2); x.fill();
  }
};
/** A colour's brightness (0 dark … 1 light). */
const luma = (c: string) => { const k = new THREE.Color(c); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };

/** The stop sign: a red octagon with a white border and the word (ALTO), clear round it. */
const drawOctagon = (word: string): Draw => (x, w, h) => {
  const oct = (r: number) => { x.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + (i / 8) * Math.PI * 2; x[i ? "lineTo" : "moveTo"](w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } x.closePath(); };
  x.fillStyle = "#ffffff"; oct(w * 0.5); x.fill();
  x.fillStyle = "#c62828"; oct(w * 0.44); x.fill();
  x.fillStyle = "#ffffff"; x.textAlign = "center"; x.textBaseline = "middle";
  fit(x, word, h * 0.36, w * 0.7);
  x.fillText(word, w / 2, h / 2 + 2);
};

/** The speed bump warning: a yellow diamond, a black border, the word (TOPE) and a bump under it. */
const drawDiamond = (word: string): Draw => (x, w, h) => {
  const dia = (r: number) => { x.beginPath(); x.moveTo(w / 2, h / 2 - r); x.lineTo(w / 2 + r, h / 2); x.lineTo(w / 2, h / 2 + r); x.lineTo(w / 2 - r, h / 2); x.closePath(); };
  x.fillStyle = "#1d1d1d"; dia(w * 0.5); x.fill();
  x.fillStyle = "#f6c90e"; dia(w * 0.44); x.fill();
  x.fillStyle = "#1d1d1d"; x.textAlign = "center"; x.textBaseline = "middle";
  fit(x, word, h * 0.25, w * 0.54);
  x.fillText(word, w / 2, h * 0.43);
  x.beginPath(); x.ellipse(w / 2, h * 0.64, w * 0.15, h * 0.06, 0, Math.PI, 0); x.fill();
  x.fillRect(w * 0.3, h * 0.64, w * 0.4, h * 0.025);
};

// ------------------------------------------------------------------------------------------------ the malecón

const WHITE = "#f4f1ea", STONE = "#d9cdb5", WOOD = "#8a6a4a", THATCH = "#c49a5c", THATCH_DARK = "#a57c45", IRON = "#2b2b2e";

/** Where the malecón's wall stands (z) and how far it runs (x). */
export const MALECON = { z: -66.3, x0: -104, x1: 124 };
/** The openings in the wall: down to the beach, and the pier's boardwalk. */
const OPENINGS: [number, number][] = [[-97.2, -94.8], [-73.2, -70.8], [-49.2, -46.8], [-32.6, -27.4], [-13.2, -10.8], [10.8, 13.2], [34.8, 37.2], [58.8, 61.2], [82.8, 85.2], [106.8, 109.2]];

/** The malecón: a low white wall with a stone cap and pillars along the top of the beach, open where steps go down to
 *  the sand and where the pier's boardwalk crosses; a plaque with its name by the pier. Returns where its benches go
 *  (facing the sea; town.ts puts them there, with their seats). */
export function malecon(parts: Part[], col: Colliders, atlas: SignAtlas, name: string): [number, number, number][] {
  const { z, x0, x1 } = MALECON;
  let a = x0;
  const pillar = (x: number) => {
    parts.push([box(0.5, 0.95, 0.5, x, 0.475, z), WHITE]);
    parts.push([box(0.6, 0.1, 0.6, x, 1.0, z), STONE]);
  };
  for (const [o0, o1] of [...OPENINGS, [x1, x1] as [number, number]]) {
    const len = o0 - a;
    if (len > 0.4) {
      parts.push([box(len, 0.7, 0.36, (a + o0) / 2, 0.35, z), WHITE]);
      parts.push([box(len, 0.08, 0.46, (a + o0) / 2, 0.74, z), STONE]);
      // A glazed blue line and quiet green tile on the sea face; the named plaque stays on the road face.
      const mid = (a + o0) / 2;
      parts.push([new THREE.PlaneGeometry(len - 0.3, 0.055).rotateY(Math.PI).translate(mid, 0.615, z - 0.185), "#497a8c"]);
      parts.push([new THREE.PlaneGeometry(len - 0.3, 0.03).rotateY(Math.PI).translate(mid, 0.685, z - 0.185), "#b5b8a5"]);
      if (len > 4) parts.push([new THREE.PlaneGeometry(0.18, 0.18).rotateZ(Math.PI / 4).rotateY(Math.PI)
        .translate(a + len / Math.ceil(len / 6) * 0.5, 0.42, z - 0.185), "#3c887c"]);
      col.addBox((a + o0) / 2, z, len, 0.5, undefined, "carRim");
      for (let k = 1; k * 6 < len - 1; k++) pillar(a + (len / Math.ceil(len / 6)) * k);
      pillar(a); pillar(o0);
    }
    a = o1;
  }
  // the name on a tile plaque by the pier's boardwalk, on the road side
  atlas.add("malecon", 384, 128, (x, w, h) => {
    x.fillStyle = "#f7f3ea"; roundRect(x, 2, 2, w - 4, h - 4, 14); x.fill();
    x.lineWidth = 8; x.strokeStyle = "#1f6f8b"; roundRect(x, 10, 10, w - 20, h - 20, 10); x.stroke();
    x.fillStyle = "#1f6f8b"; x.textAlign = "center"; x.textBaseline = "middle";
    fit(x, name, h * 0.56, w * 0.8, "Georgia, serif", "900"); x.fillText(name, w / 2, h / 2 + 3);
  }, 1.2, 0.4, -34.1, 0.55, z + 0.19, 0);
  // benches facing the sea, between the openings and clear of the lamps
  const benches: [number, number, number][] = [];
  for (const bx of [-88, -60, -40, -21, 0, 22, 46, 70, 94, 116]) benches.push([bx, z + 1.25, Math.PI]);
  return benches;
}

/** The two lanterns of a malecón lamp post, on a curved arm (the post itself is town.ts's). */
export function lanternArm(add: (key: "post" | "glass", g: THREE.BufferGeometry) => void, x: number, z: number) {
  add("post", box(1.5, 0.09, 0.09, x, 4.25, z));
  for (const s of [-1, 1]) {
    add("post", cyl(0.03, 0.03, 0.3, x + s * 0.7, 4.07, z, 5));
    add("post", cyl(0.17, 0.12, 0.12, x + s * 0.7, 3.88, z, 6));
    add("glass", new THREE.SphereGeometry(0.2, 7, 5).scale(1, 1.25, 1).translate(x + s * 0.7, 3.62, z));
    add("post", box(0.08, 0.08, 0.08, x + s * 0.74, 4.33, z));
  }
}

/** A kiosk on the malecón (cenote tours): a little painted hut with a counter, a thatched roof and its sign. */
export function kiosk(parts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, sign: string) {
  const wall = "#2a9d8f";
  const shell = box(2.4, 2.2, 1.5, x, 1.1, z);
  shell.setIndex(Array.from(shell.index!.array).filter((_, i) => i < 24 || i >= 30));
  shell.clearGroups();
  parts.push([shell, wall]);
  const face = (w: number, h: number, u: number, y: number, depth: number, ink: string, rot = 0) =>
    parts.push([new THREE.PlaneGeometry(w, h).rotateY(rot).translate(x + u, y, z + depth), ink]);
  face(2.4, 1.16, 0, 0.58, 0.75, wall);
  face(2.4, 0.14, 0, 2.13, 0.75, wall);
  for (const s of [-1, 1]) {
    face(0.3, 0.9, s * 1.05, 1.61, 0.75, wall);
    face(Math.hypot(0.40, 0.14), 0.9, s * 0.83, 1.61, 0.55, "#EBD9AD", -s * Math.atan2(0.40, 0.14));
  }
  face(1.52, 0.9, 0, 1.61, 0.35, "#476F70");
  const reveal: [number, number][] = [[-0.76, 0.35], [0.76, 0.35], [0.9, 0.75], [-0.9, 0.75]];
  parts.push([groundFace(reveal).rotateZ(Math.PI).translate(x, 2.06, z), "#364E49"],
    [groundFace(reveal).translate(x, 1.16, z), "#C08A52"]);
  const counter = box(2.5, 0.12, 0.5, x, 1.1, z + 0.95);
  counter.setIndex(Array.from(counter.index!.array).filter((_, i) => i < 18 || i >= 24));
  counter.clearGroups();
  parts.push([counter, "#C08A52"],
    [new THREE.PlaneGeometry(2.5, 0.5).rotateX(Math.PI / 2).translate(x, 1.04, z + 0.95), "#364E49"]);
  parts.push([box(2.5, 0.25, 1.6, x, 0.12, z), "#1f6f62"]);
  for (const s of [-1, 1]) parts.push([cyl(0.06, 0.06, 2.6, x + s * 1.3, 1.3, z + 1.05, 6), WOOD]);
  parts.push([new THREE.ConeGeometry(2.1, 1.4, 4).rotateY(Math.PI / 4).scale(1, 1, 0.82).translate(x, 2.9, z + 0.15), THATCH]);
  parts.push([new THREE.ConeGeometry(0.5, 0.4, 4).rotateY(Math.PI / 4).translate(x, 3.75, z + 0.15), THATCH_DARK]);
  col.addBox(x, z + 0.15, 2.6, 2.0, "counter");
  // the sign painted on its front under the counter, towards the street
  atlas.add("kiosk", 512, 160, drawBoard(sign, "Snorkel · Ruinas · Tulum", "#fdf3d7", "#1f6f8b", "#0f4c5c"), 2.3, 0.72, x, 0.6, z + 0.77, 0);
  // and its name on a board standing on the front of the roof, over the heads of whoever is at the counter (from the
  // walkway in front, the one under the counter is behind the learner)
  for (const s of [-1, 1]) parts.push([cyl(0.04, 0.04, 0.5, x + s * 0.9, 2.72, z + 0.95, 6), WOOD]);
  parts.push([box(2.48, 0.8, 0.05, x, 3.33, z + 0.95), "#0f4c5c"]);
  atlas.add("kioskroof:" + sign, 640, 206, drawBoard(sign, "", "#fdf3d7", "#1f6f8b", "#0f4c5c"), 2.44, 0.78, x, 3.33, z + 0.98, 0);
  atlas.add("kioskroof:" + sign, 640, 206, drawBoard(sign, "", "#fdf3d7", "#1f6f8b", "#0f4c5c"), 2.44, 0.78, x, 3.33, z + 0.92, Math.PI);
}

/** Palapas on the sand: a thatched umbrella on a wooden pole, with two wooden loungers in front of it (towards the
 *  sea) and a towel on one. */
export function palapas(parts: Part[], col: Colliders, spots: [number, number][], thatch = false, roofs: Part[] = parts): [number, number][] {
  const r = rand(91);
  const towels = ["#e4007c", "#00a6a6", "#f6a800", "#ff5a36", "#1f6fd1"];
  const loungers: [number, number][] = [];
  spots.forEach(([x, z], i) => {
    parts.push([new THREE.CylinderGeometry(0.09, 0.11, 2.7, 6, 1, true).translate(x, 1.35, z), WOOD]);
    roofs.push([new THREE.ConeGeometry(2.1, 1.05, 10).translate(x, 3.05, z), THATCH]);
    roofs.push([new THREE.CylinderGeometry(2.1, 2.2, 0.3, 10, 1, true).translate(x, 2.4, z), THATCH_DARK]);
    roofs.push([new THREE.ConeGeometry(0.4, 0.4, 8).translate(x, 3.72, z), THATCH_DARK]);
    if (thatch) {
      // (graphics round 4) the thatch in layers, a second, darker skirt of palm leaves over the first, and a ragged
      // fringe of leaf ends round its edge
      roofs.push([new THREE.ConeGeometry(1.55, 0.75, 10, 1, true).rotateY(0.3).translate(x, 3.3, z), THATCH_DARK]);
      roofs.push([new THREE.ConeGeometry(1.0, 0.5, 9, 1, true).rotateY(0.6).translate(x, 3.55, z), THATCH]);
      for (let k = 0; k < 18; k++) {
        const a = (k / 18) * Math.PI * 2 + (k % 2) * 0.08, rr = 2.12 + (k % 3) * 0.05;
        roofs.push([new THREE.ConeGeometry(0.17, 0.4 + (k % 3) * 0.1, 4).rotateX(Math.PI).translate(x + Math.cos(a) * rr, 2.12 - (k % 3) * 0.05, z + Math.sin(a) * rr), k % 2 ? THATCH : THATCH_DARK]);
      }
    }
    col.addCircle(x, z, 0.16);
    for (const s of [-1, 1]) {
      const lx = x + s * 0.95, lz = z - 0.9; // in front of the pole, towards the sea (-z)
      const planks: [number, THREE.ColorRepresentation][] = [[0.19, "#bc8d59"], [0.025, "#805a3e"],
        [0.19, "#c59b6b"], [0.025, "#805a3e"], [0.19, "#bc8d59"]];
      for (const [g, color] of boxTopBands(0.62, 0.08, 1.4, "#b07a46", planks))
        parts.push([g.translate(lx, 0.32, lz - 0.2), color]);
      for (const [g, color] of boxTopBands(0.62, 0.07, 0.75, "#b07a46", planks))
        parts.push([g.rotateX(-0.6).translate(lx, 0.55, lz + 0.72), color]);
      for (const dz of [-0.8, 0.45]) parts.push([box(0.56, 0.3, 0.05, lx, 0.15, lz + dz), "#7a5236"]);
      if ((i + (s > 0 ? 1 : 0)) % 2 === 0) parts.push([box(0.5, 0.02, 1.3, lx, 0.37, lz - 0.15), towels[Math.floor(r() * towels.length)]]);
      col.addBox(lx, lz, 0.7, 2.0);
      loungers.push([lx, lz - 0.2]);
    }
  });
  return loungers;
}

/** A lancha (an open fishing boat, white with a stripe in `stripe`) made round (0, 0), the bow towards +z: its hull
 *  with a floor inside, the stripe along the gunwale, two thwarts and an outboard motor at the stern. */
export function lanchaParts(stripe: string) {
  const parts: Part[] = [];
  const outline = (inset: number) => {
    const s = new THREE.Shape();
    const w = 0.85 - inset, b = 3.3 - inset * 1.6, st = -3.0 + inset;
    s.moveTo(-w, st); s.lineTo(w, st); s.lineTo(w, 1.0); s.quadraticCurveTo(w * 0.95, 2.4, 0, b);
    s.quadraticCurveTo(-w * 0.95, 2.4, -w, 1.0); s.lineTo(-w, st);
    return s;
  };
  // ExtrudeGeometry lies along +z: turned so it stands up (y) and the outline is the boat seen from above
  const ext = (s: THREE.Shape, depth: number, y: number) => new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 4 })
    .rotateX(Math.PI / 2).translate(0, y + depth, 0);
  const shell = outline(0);
  shell.holes.push(new THREE.Path(outline(0.09).getPoints(4)));
  const hull = ext(outline(0), 0.22, 0);
  parts.push([hull, "#f4f6f8"]);
  parts.push([ext(shell, 0.55, 0.22), "#f4f6f8"]);
  const band = outline(-0.01);
  band.holes.push(new THREE.Path(outline(0.08).getPoints(4)));
  parts.push([ext(band, 0.12, 0.62), stripe]);
  const deck = 0.24, aftBench = -1.2;
  parts.push([box(0.045, 0.045, 1.65, 0.05, deck + 0.78, -2.3), "#55595e"]); // tiller extension reaches the helmsman
  parts.push([ext(outline(0.09), 0.02, deck - 0.02), "#9fb7c4"]);
  for (const z of [aftBench, 0.6]) parts.push([box(1.62, 0.06, 0.32, 0, 0.55, z), "#b8895a"]);
  parts.push([box(0.4, 0.5, 0.45, 0, 1.0, -3.15), "#2f3136"]); // the motor's cowl
  parts.push([box(0.12, 0.7, 0.14, 0, 0.45, -3.25), "#55595e"]);
  parts.push([box(0.4, 0.1, 0.45, 0, 1.27, -3.15), "#e9ecef"]);
  const cavity = new THREE.ShapeGeometry(outline(0.09), 4).rotateX(Math.PI / 2).translate(0, 0.73, 0);
  return { parts, hull, deck, aftBench, cavity };
}

// ------------------------------------------------------------------------------------------------ buildings

/** A palapa roof: a thatched hip roof over the whole building, overhanging, with a darker crown. */
export function palapaRoof(parts: Part[], x: number, z: number, w: number, d: number, h: number, muelle = false) {
  const k = muelle ? Math.SQRT1_2 : 1 / Math.SQRT1_2, hw = w / 2 + 1.6, hd = d / 2 + 1.6, H = 3.4;
  const straw = muelle ? "#B88950" : THATCH, woven = muelle ? "#745538" : THATCH_DARK;
  const hip = (geo: THREE.BufferGeometry, y: number, scale = 1) => {
    geo.rotateY(Math.PI / 4).scale(hw * scale / k, 1, hd * scale / k);
    if (muelle) {
      // The landward west corner pulls back from the adjacent lantern and its vault clearance.
      const p = geo.getAttribute("position");
      for (let i = 0; i < p.count; i++) {
        if (p.getX(i) < -0.01 && p.getZ(i) > 0.01) p.setZ(i, p.getZ(i) - 2.35 * scale);
      }
      geo.computeVertexNormals();
    }
    return geo.translate(x, y, z);
  };
  const bandHeight = 0.25;
  const hipBase = muelle ? h + 0.20 + bandHeight : h - 0.25;
  const rise = muelle ? H - 0.70 : H;
  parts.push([hip(new THREE.ConeGeometry(1, rise, 4), hipBase + rise / 2), straw]);
  parts.push([hip(new THREE.ConeGeometry(1, 0.9, 4), h - 0.25 + H - 0.18, 0.28), woven]);
  parts.push([hip(new THREE.CylinderGeometry(1, 1, bandHeight, 4, 1, true), muelle ? hipBase - bandHeight / 2 : h - 0.32), woven]);
}

/** A flat roof's parapet (in the wall's colour, capped in the trim's) and its tinacos: black water tanks on little
 *  stands at these spots, sometimes with a white gas tank beside one. */
export function parapetAndTinacos(parts: Part[], b: { x: number; z: number; w: number; d: number; h: number; color: string; trim?: string; id: string }, tanks: [number, number][]) {
  const y0 = b.h + 0.2, ph = 0.75, t = 0.28, cap = b.trim ?? "#ffffff";
  for (const s of [-1, 1]) {
    parts.push([box(b.w + 0.1, ph, t, b.x, y0 + ph / 2, b.z + s * (b.d / 2 - t / 2 + 0.05)), b.color]);
    parts.push([box(t, ph, b.d + 0.1, b.x + s * (b.w / 2 - t / 2 + 0.05), y0 + ph / 2, b.z), b.color]);
    parts.push([box(b.w + 0.24, 0.07, t + 0.12, b.x, y0 + ph + 0.035, b.z + s * (b.d / 2 - t / 2 + 0.05)), cap]);
    parts.push([box(t + 0.12, 0.07, b.d + 0.24, b.x + s * (b.w / 2 - t / 2 + 0.05), y0 + ph + 0.035, b.z), cap]);
  }
  const r = rand([...b.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 3) % 100000 + 4242);
  tanks.forEach(([tx, tz], i) => {
    const big = r() < 0.5 ? 1.1 : 0.9;
    parts.push([box(0.95 * big, 0.45, 1.0 * big, tx, b.h + 0.35, tz), "#9a9890"]);
    parts.push([new THREE.CylinderGeometry(0.56 * big, 0.56 * big, 1.15 * big, 10, 1, true).translate(tx, b.h + 0.58 + 0.575 * big, tz), "#1d1f22"]);
    parts.push([new THREE.ConeGeometry(0.56 * big, 0.22 * big, 10).translate(tx, b.h + 0.58 + 1.26 * big, tz), "#1d1f22"]);
    parts.push([new THREE.ConeGeometry(0.22, 0.12, 8).translate(tx, b.h + 0.64 + 1.37 * big, tz), "#2b2e33"]);
    if (i === 0 && r() < 0.5) {
      parts.push([cyl(0.2, 0.2, 1.0, tx + 1.1, b.h + 0.7, tz + 0.3, 8), "#e8e8e8"]);
      parts.push([new THREE.ConeGeometry(0.2, 0.14, 8).translate(tx + 1.1, b.h + 1.27, tz + 0.3), "#e8e8e8"]);
    }
  });
}

/** Iron bars ("protecciones") in front of a window: upright bars and three cross bars, as flat strips facing the
 *  street (two triangles each: a town has a hundred barred windows). `at` places geometry made round the window's
 *  centre (x across it, z out of the wall). */
export function windowBars(parts: Part[], at: (g: THREE.BufferGeometry) => THREE.BufferGeometry, ww: number, wh: number) {
  const n = Math.max(3, Math.round(ww / 0.3));
  for (let i = 0; i <= n; i++) parts.push([at(new THREE.PlaneGeometry(0.04, wh + 0.14).translate(-ww / 2 + (i * ww) / n, 0, 0.13)), IRON]);
  for (const y of [-wh / 2 - 0.04, wh / 2 + 0.04, wh * 0.1]) parts.push([at(new THREE.PlaneGeometry(ww + 0.08, 0.04).translate(0, y, 0.135)), IRON]);
}

/** A house's front in the Mexican way, where Maple Harbor has a picket fence, a mailbox and a chimney: a low wall
 *  (a barda) in the house's colours with gate posts and an iron gate standing open, and a potted plant where the
 *  mailbox was. `P(u, v)` is a point `u` along the front and `v` out from it, `rot` the front's heading. */
export function houseFront(parts: Part[], P: (u: number, v: number) => [number, number], rot: number, w: number, wall: string, trim: string, gate: number, mailbox: [number, number]) {
  const v = 5.6, len = w / 2 - gate;
  for (const s of [-1, 1]) {
    const [x, z] = P(s * (gate + len / 2), v);
    parts.push([place(box(len, 1.0, 0.25, 0, 0.5, 0), x, z, rot), wall]);
    parts.push([place(box(len + 0.06, 0.08, 0.35, 0, 1.04, 0), x, z, rot), trim]);
    const [gx, gz] = P(s * gate, v);
    parts.push([place(box(0.38, 1.35, 0.38, 0, 0.675, 0), gx, gz, rot), wall]);
    parts.push([place(new THREE.OctahedronGeometry(0.18).translate(0, 1.47, 0), gx, gz, rot), trim]);
  }
  // the gate: one iron leaf swung open into the yard
  const [hx, hz] = P(-gate + 0.15, v);
  const lp: Part[] = [];
  const lw = gate * 2 - 0.4;
  lp.push([box(lw, 0.05, 0.05, lw / 2, 0.15, 0), IRON], [box(lw, 0.05, 0.05, lw / 2, 1.05, 0), IRON]);
  // (the bars as strips seen from both sides: two each way)
  for (let i = 0; i <= 8; i++) for (const r of [0, Math.PI]) lp.push([new THREE.PlaneGeometry(0.035, 0.95).rotateY(r).translate((i / 8) * lw, 0.6, 0), IRON]);
  for (const [g, c] of lp) parts.push([place(g.rotateY(-1.25), hx, hz, rot), c]);
  // a big terracotta pot with a plant
  const [mx, mz] = mailbox;
  parts.push([cyl(0.32, 0.24, 0.55, mx, 0.275, mz, 10), "#c56f4c"]);
  parts.push([new THREE.IcosahedronGeometry(0.48, 0).scale(1, 1.1, 1).translate(mx, 0.95, mz), "#3f7d3a"]);
  for (let i = 0; i < 5; i++) parts.push([new THREE.OctahedronGeometry(0.1).translate(mx + Math.cos(i * 1.3) * 0.32, 1.05 + (i % 2) * 0.2, mz + Math.sin(i * 1.3) * 0.32), "#e63946"]);
}

/** Bougainvillea climbing a front wall beside the door and spilling along its top: a woody trunk from the ground that
 *  branches out, the leaves as clumps flattened against the wall, close enough to overlap into one mass that fans out
 *  towards the top, the magenta bracts in clusters over its outside, and a crown along the top of the wall, thickest
 *  over the trunk and thinner towards its ends, that spills over the top. `P(u, v)` as for houseFront; `u0` where it
 *  grows, `span` how far the crown reaches each way, `top` the wall's height; `keep` the wall's sign (u and height
 *  ranges): no leaves in front of its words, the ones that would be go beside it, on the plant's side (docs/SIGNS.md). */
export function bougainvillea(parts: Part[], P: (u: number, v: number) => [number, number], u0: number, span: number, top: number, seed: number, keep?: { u0: number; u1: number; y0: number; y1: number }) {
  const r = rand(seed);
  const LEAVES = ["#3f7d3a", "#2f6b34", "#4a8a3c"], PINKS = ["#f2369a", "#e62e8a", "#ff4fa8", "#d81b7a", "#c2187f"];
  // the wall's frame: x along it, y up, z out of it (P's v), for shapes flattened against it
  const [ox, oz] = P(0, 0), [nx, nz] = P(0, 1);
  const out = new THREE.Vector3(nx - ox, 0, nz - oz).normalize(), up = new THREE.Vector3(0, 1, 0);
  const frame = new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, out), up, out);
  const at = (g: THREE.BufferGeometry, u: number, y: number, v: number, c: string) => { const [x, z] = P(u, v); parts.push([g.applyMatrix4(frame).translate(x, y, z), c]); };
  const clump = (u: number, y: number, v: number, s: number, c: string, wide: number, flat: number) => {
    const g = new THREE.IcosahedronGeometry(s, 0).rotateZ(r() * Math.PI).scale(wide, 0.78 + r() * 0.18, flat);
    const half = s * wide + 0.05;
    if (keep && y + s > keep.y0 && y - s < keep.y1 && u + half > keep.u0 && u - half < keep.u1) u = u0 > (keep.u0 + keep.u1) / 2 ? keep.u1 + half : keep.u0 - half;
    at(g, u, y, v, c);
  };
  const leaves = (u: number, y: number, s: number, v = 0.2) => clump(u, y, v, s, LEAVES[Math.floor(r() * LEAVES.length)], 1.35, 0.42);
  const bracts = (u: number, y: number, s: number, v = 0.36) => clump(u, y, v, s, PINKS[Math.floor(r() * PINKS.length)], 1.2, 0.55);
  // the trunk, leaning a little, and two branches from it towards the sides of the mass
  const lean = (r() - 0.5) * 0.4, fork = 1.5;
  const stem = (pts: [number, number][], r0: number) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ua, ya] = pts[i], [ub, yb] = pts[i + 1];
      const [xa, za] = P(ua, 0.1), [xb, zb] = P(ub, 0.1);
      const a = new THREE.Vector3(xa, ya, za), b = new THREE.Vector3(xb, yb, zb);
      const g = new THREE.CylinderGeometry(r0 * 0.8, r0, a.distanceTo(b) + 0.04, 5, 1, true);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, b.clone().sub(a).normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
      parts.push([g, "#6b4a2f"]);
    }
  };
  stem([[u0, 0], [u0 + lean * 0.5, 0.8], [u0 + lean, fork]], 0.07);
  for (const s of [-1, 1]) stem([[u0 + lean, fork], [u0 + lean + s * 0.45, fork + 0.9], [u0 + lean + s * 0.7, fork + 2.0]], 0.045);
  // the mass: rows of clumps fanning out from just under the fork to the top, leaves and bracts over them (about a
  // thousand triangles a plant: the town draws them all in one mesh, at every view)
  const rows = Math.max(3, Math.round((top - fork + 0.3) / 0.75));
  for (let k = 0; k < rows; k++) {
    const f = k / (rows - 1), y = fork - 0.3 + f * (top - fork - 0.1);
    const half = 0.3 + f * 1.25, n = 1 + Math.round(half / 0.68);
    for (let i = 0; i < n; i++) {
      const u = u0 + lean + (n === 1 ? 0 : -half + (2 * half * i) / (n - 1)) + (r() - 0.5) * 0.25, yy = y + (r() - 0.5) * 0.25;
      leaves(u, yy, 0.5 + r() * 0.14);
      if (r() < 0.75) bracts(u + (r() - 0.5) * 0.45, yy + (r() - 0.3) * 0.35, 0.3 + r() * 0.1);
    }
  }
  // the crown along the top: thickest over the trunk, thinner towards its ends, spilling over the wall's top
  const n = Math.max(3, Math.round(span * 1.9));
  for (let i = 0; i <= n; i++) {
    const t = (i / n) * 2 - 1, mid = 1 - Math.abs(t), u = u0 + lean + t * span + (r() - 0.5) * 0.2;
    leaves(u, top - 0.05 - mid * 0.3, 0.44 + mid * 0.2, 0.12);
    bracts(u + (r() - 0.5) * 0.35, top + 0.02 - mid * 0.2, 0.28 + mid * 0.08, 0.3);
    if (r() < 0.5) bracts(u + (r() - 0.5) * 0.3, top + 0.22, 0.17 + r() * 0.06, 0.05);
  }
}

/** A Mexican flag hanging at (x, y, z), turned to `rot`: green, white and red, the eagle a brown dot in the middle. */
export function mexicanFlag(parts: Part[], x: number, y: number, z: number, rot: number, w: number, h: number) {
  ["#006847", "#ffffff", "#ce1126"].forEach((c, i) => parts.push([place(box(w / 3 + 0.002, h, 0.04, (i - 1) * (w / 3), y, 0), x, z, rot), c]));
  parts.push([place(new THREE.CylinderGeometry(h * 0.13, h * 0.13, 0.06, 10).rotateX(Math.PI / 2).translate(0, y, 0), x, z, rot), "#8a5a2b"]);
}

// ------------------------------------------------------------------------------------------------ the church

/** A parroquia facing the square: an ochre nave under a barrel vault with buttresses and small windows, a white
 *  facade with pilasters, an arched wooden door at the top of three steps and a round window over it, and on top an
 *  espadaña (a bell gable) with three bells in two tiers and a cross. (x, z) is the foot of the steps' top. */
export function church(parts: Part[], col: Colliders, x: number, z: number, face: Face): void {
  const rot = faceRot(face), add = (g: THREE.BufferGeometry, c: string) => parts.push([place(g, x, z, rot), c]);
  const OCHRE = "#e7b04a", TRIM = "#f7f2e6", D = 10, W = 9;
  // the nave and its vault
  add(box(W - 0.6, 7.4, D - 0.6, 0, 3.7, -(0.6 + (D - 0.6) / 2)), OCHRE);
  add(new THREE.CylinderGeometry((W - 0.6) / 2, (W - 0.6) / 2, D - 0.9, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).scale(1, 0.45, 1).translate(0, 7.4, -(0.6 + (D - 0.6) / 2)), "#f1ece2");
  add(box(W - 0.4, 0.25, D - 0.4, 0, 7.45, -(0.6 + (D - 0.6) / 2)), TRIM);
  for (const s of [-1, 1]) {
    for (const bz of [-3.6, -7.4]) add(box(0.5, 6.2, 0.9, s * (W / 2 - 0.05), 3.1, bz), TRIM); // buttresses
    for (const wz of [-2.1, -5.5, -8.9]) {
      add(box(0.06, 1.5, 0.8, s * (W / 2 - 0.27), 4.7, wz), "#3b4654");
      add(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 10, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).translate(s * (W / 2 - 0.27), 5.45, wz), "#3b4654");
    }
  }
  // the facade: the wall, its plinth and cornice, two pilasters
  add(box(W, 8.6, 0.6, 0, 4.3, -0.3), OCHRE);
  add(box(W + 0.2, 0.7, 0.8, 0, 0.35, -0.3), "#cdb98f");
  add(box(W + 0.4, 0.32, 0.85, 0, 8.6, -0.3), TRIM);
  for (const s of [-1, 1]) add(box(0.7, 8.4, 0.25, s * (W / 2 - 0.35), 4.3, 0.1), TRIM);
  // three steps up to the door
  for (let i = 0; i < 3; i++) add(box(4.6, 0.15 * (i + 1), 0.45, 0, 0.075 * (i + 1), 1.13 - i * 0.45), "#d6c7a8");
  // the arched door and its stone frame, the round window
  add(box(2.0, 3.0, 0.1, 0, 1.95, 0.04), "#5b3a22");
  add(new THREE.CylinderGeometry(1.0, 1.0, 0.1, 16, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(0, 3.45, 0.04), "#5b3a22");
  add(box(0.04, 2.9, 0.12, 0, 1.95, 0.1), "#3d2716");
  for (const s of [-1, 1]) add(box(0.32, 3.0, 0.2, s * 1.16, 1.95, 0.08), TRIM);
  add(new THREE.TorusGeometry(1.16, 0.16, 4, 12, Math.PI).translate(0, 3.45, 0.08), TRIM);
  add(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 18).rotateX(Math.PI / 2).translate(0, 6.15, 0.02), "#2d3a4a");
  add(new THREE.TorusGeometry(0.8, 0.12, 4, 14).translate(0, 6.15, 0.06), TRIM);
  // the espadaña: two tiers of openings with a bell in each, on the facade above the cornice
  const pier = (x0: number, x1: number, y0: number, y1: number) => add(box(x1 - x0, y1 - y0, 0.6, (x0 + x1) / 2, (y0 + y1) / 2, -0.3), OCHRE);
  const bell = (bx: number, top: number, s: number) => {
    const g = new THREE.LatheGeometry([[0.02, 0.5], [0.12, 0.48], [0.18, 0.4], [0.21, 0.22], [0.28, 0.05], [0.33, 0]].map(([r, y]) => new THREE.Vector2(r * s, y * s)), 10);
    add(g.translate(bx, top - 0.5 * s, -0.3), "#8c6a2c");
    add(box(1.0, 0.1, 0.12, bx, top + 0.02, -0.3), "#3d2716");
  };
  pier(-3.2, -2.05, 8.75, 11.2); pier(-0.95, 0.95, 8.75, 11.2); pier(2.05, 3.2, 8.75, 11.2);
  for (const s of [-1, 1]) { pier(s > 0 ? 0.95 : -2.05, s > 0 ? 2.05 : -0.95, 8.75, 9.1); pier(s > 0 ? 0.95 : -2.05, s > 0 ? 2.05 : -0.95, 10.85, 11.2); bell(s * 1.5, 10.8, 1); }
  add(box(6.8, 0.18, 0.75, 0, 11.27, -0.3), TRIM);
  pier(-1.6, -0.5, 11.35, 13.0); pier(0.5, 1.6, 11.35, 13.0); pier(-0.5, 0.5, 11.35, 11.6); pier(-0.5, 0.5, 12.65, 13.0);
  bell(0, 12.6, 0.85);
  for (const s of [-1, 1]) {
    add(box(1.6, 0.4, 0.6, s * 2.4, 11.55, -0.3), OCHRE); // the shoulders stepping down to the sides
    add(box(0.9, 0.35, 0.6, s * 2.05, 11.92, -0.3), OCHRE);
    add(new THREE.ConeGeometry(0.18, 0.55, 6).translate(s * 3.05, 12.03, -0.3), TRIM); // finials
    add(new THREE.SphereGeometry(0.13, 8, 6).translate(s * 1.6, 13.25, -0.3), TRIM);
  }
  const crest = new THREE.Shape();
  crest.moveTo(-1.7, 0); crest.lineTo(0, 0.75); crest.lineTo(1.7, 0); crest.lineTo(-1.7, 0);
  add(new THREE.ExtrudeGeometry(crest, { depth: 0.6, bevelEnabled: false }).translate(0, 13.08, -0.6), OCHRE);
  add(box(3.6, 0.15, 0.72, 0, 13.05, -0.3), TRIM);
  add(box(0.13, 1.1, 0.13, 0, 14.35, -0.3), TRIM); // the cross
  add(box(0.62, 0.13, 0.13, 0, 14.55, -0.3), TRIM);
  blockRect(col, x, z, rot, -W / 2 - 0.3, W / 2 + 0.3, -D, 0);
}

// ------------------------------------------------------------------------------------------------ street furniture

/** A street sign post at a corner: a pole and two name blades, one along each street (both read from both sides). */
export function streetSign(parts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, ew: string, ns: string) {
  // (the pole up to the blades, one standing on the other: through them, it hid a letter in the middle of the name)
  const top = ns ? 2.5 : 2.86;
  parts.push([cyl(0.045, 0.05, top, x, top / 2, z, 6), "#7d868c"]);
  if (ns && ew) parts.push([box(0.07, 0.05, 0.07, x, 2.84, z), "#7d868c"]);
  if (ew) atlas.add("street:" + ew, 384, 96, drawBlade(ew), 1.3, 0.32, x, 3.02, z, 0, true);
  if (ns) atlas.add("street:" + ns, 384, 96, drawBlade(ns), 1.3, 0.32, x, 2.66, z, Math.PI / 2, true);
  col.addCircle(x, z, 0.1);
}

/** The stop sign's face (its octagon, front and back) at the top of Maple Harbor's pole. */
export function stopFace(atlas: SignAtlas, word: string, x: number, z: number) {
  atlas.add("stop:" + word, 128, 128, drawOctagon(word), 0.8, 0.8, x, 2.45, z + 0.02, 0, true);
}

/** A tope (speed bump) across a road from (x1, z1) to (x2, z2): a low hump painted in yellow and black stripes; and
 *  its yellow warning sign on a post at (sx, sz), facing the traffic coming up to it. */
export function tope(parts: Part[], col: Colliders, atlas: SignAtlas, word: string, x1: number, z1: number, x2: number, z2: number, sx: number, sz: number, srot: number) {
  const len = Math.hypot(x2 - x1, z2 - z1), n = Math.max(2, Math.round(len / 0.6)), rot = Math.atan2(x2 - x1, z2 - z1);
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n, piece = len / n;
    // a closed cylinder lying along the bump's line (across the road), squashed into a hump 0.1 m high and 0.8 m
    // wide, its middle at the road's surface (the lower half is under it)
    const g = new THREE.CylinderGeometry(0.4, 0.4, piece, 12).rotateX(Math.PI / 2).scale(1, 0.25, 1);
    parts.push([place(g, x1 + (x2 - x1) * f, z1 + (z2 - z1) * f, rot), i % 2 ? "#2a2a2a" : "#f2c230"]);
  }
  parts.push([cyl(0.04, 0.04, 2.3, sx, 1.15, sz, 6), "#7d868c"]);
  // (in front of its post: on it, the post hid the middle of the word)
  atlas.add("tope:" + word, 128, 128, drawDiamond(word), 0.75, 0.75, sx + Math.sin(srot) * 0.05, 2.2, sz + Math.cos(srot) * 0.05, srot, false);
  col.addCircle(sx, sz, 0.08, "sign");
}

/** A tricycle food cart (elotes and esquites): a steel box on two front wheels with a pot steaming on top, the
 *  rider's seat and a wheel behind, a striped parasol and the painted sign on the box's sides. */
export function foodCart(parts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, rot: number, sign: string) {
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  const steel = "#c9ced3", red = "#c8102e";
  add(box(0.85, 0.65, 1.2, 0, 0.82, 0.45), steel);
  add(box(0.87, 0.14, 1.22, 0, 0.62, 0.45), red);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.27, 0.045, 6, 14).rotateY(Math.PI / 2).translate(s * 0.5, 0.3, 0.45), "#26292e");
  add(new THREE.TorusGeometry(0.27, 0.045, 6, 14).rotateY(Math.PI / 2).translate(0, 0.3, -0.85), "#26292e");
  add(box(0.06, 0.06, 1.0, 0, 0.55, -0.4), "#26292e");
  add(box(0.06, 0.5, 0.06, 0, 0.8, -0.65), "#26292e");
  add(box(0.3, 0.08, 0.36, 0, 1.08, -0.68), "#1d1d1d");
  add(box(0.6, 0.05, 0.05, 0, 1.25, -0.2), "#26292e");
  add(cyl(0.26, 0.24, 0.42, 0.1, 1.36, 0.6, 14), "#dfe3e6"); // the pot of elotes and its lid
  add(new THREE.SphereGeometry(0.26, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.4, 1).translate(0.1, 1.57, 0.6), "#c9ced3");
  for (const [bx, c] of [[-0.25, "#f4f1ea"], [-0.32, "#c8102e"], [-0.18, "#f2c230"]] as [number, string][]) add(cyl(0.04, 0.04, 0.18, bx, 1.24, 0.1 + bx, 8), c);
  // the parasol on the box's front edge, in line with the name's board (beside it, its pole crossed the words)
  add(cyl(0.02, 0.02, 1.7, 0, 1.95, 1.0, 5), "#7d868c");
  const colours = ["#f6a800", "#ffffff", "#e4007c", "#ffffff", "#00a6a6", "#ffffff", "#7ac143", "#ffffff"];
  for (let i = 0; i < 8; i++) add(new THREE.ConeGeometry(1.0, 0.42, 1, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4).translate(0, 2.9, 1.0), colours[i]);
  // the sign on both sides of the box
  for (const s of [-1, 1]) {
    const o = new THREE.Vector3(s * 0.44, 0.84, 0.45).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    atlas.add("cart:" + sign, 384, 128, drawBoard(sign, "", "#fff3d0", "#c8102e", "#7a1020"), 1.1, 0.37, x + o.x, o.y, z + o.z, rot + s * Math.PI / 2);
  }
  // and its name big on a board over the box, on two posts, read from across the square (the one on the box's side
  // is a hand high: from the walkway its letters were a few pixels, and the learner stood in front of it)
  for (const bz of [-0.1, 0.92]) add(box(0.04, 0.6, 0.04, 0, 1.43, bz), "#26292e");
  add(box(0.04, 0.82, 1.54, 0, 2.11, 0.23), "#7a1020");
  for (const s of [-1, 1]) {
    const o = new THREE.Vector3(s * 0.025, 2.11, 0.23).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    atlas.add("cartboard:" + sign, 480, 256, drawBoard(sign, "", "#fff3d0", "#c8102e", "#7a1020"), 1.5, 0.8, x + o.x, o.y, z + o.z, rot + s * Math.PI / 2);
  }
  blockRect(col, x, z, rot, -0.6, 0.6, -1.2, 1.15, "counter");
}

// ------------------------------------------------------------------------------------------------ the corner shop

/** A tiendita in the ground floor of a building's front: an opening with shelves of goods, a counter, the rolled-up
 *  shutter, the painted sign over it, crates of soda bottles by the door, and a painted sign on the side wall. `P(u,
 *  v)` and `rot` as for houseFront; `side` places the side wall's sign (x, z, heading). */
export function tiendita(parts: Part[], col: Colliders, atlas: SignAtlas, P: (u: number, v: number) => [number, number], rot: number, u: number, w: number, sign: string, side: { x: number; z: number; rot: number; text: string } | null) {
  const add = (g: THREE.BufferGeometry, uu: number, v: number, c: THREE.ColorRepresentation) => { const [x, z] = P(uu, v); parts.push([place(g, x, z, rot), c]); };
  const r = rand(77);
  add(box(w - 0.4, 2.5, 0.06, 0, 1.35, 0), u, 0.04, "#3a2f2a");
  for (let k = 0; k < 3; k++) {
    add(box(w - 0.6, 0.04, 0.3, 0, 1.0 + k * 0.55, 0), u, 0.2, "#e8e2d6");
    for (let i = 0; i < 14; i++) {
      const gx = -w / 2 + 0.5 + i * ((w - 1) / 13), gh = 0.2 + r() * 0.2;
      add(box(0.15, gh, 0.15, gx, 1.02 + k * 0.55 + gh / 2, 0), u, 0.22, ["#e63946", "#f6a800", "#1f6fd1", "#2a9d8f", "#f4f1ea", "#7ac143", "#b5179e"][Math.floor(r() * 7)]);
    }
  }
  add(box(w - 0.3, 0.95, 0.55, 0, 0.475, 0), u, 0.42, "#2f6db5"); // the counter
  add(box(w - 0.2, 0.06, 0.65, 0, 0.98, 0), u, 0.42, "#c08a52");
  for (let i = 0; i < 4; i++) add(cyl(0.1, 0.1, 0.24, -w / 2 + 0.6 + i * 0.35, 1.13, 0), u, 0.42, i % 2 ? "#f4d35e" : "#e9c46a");
  add(new THREE.CylinderGeometry(0.2, 0.2, w - 0.2, 10).rotateZ(Math.PI / 2).translate(0, 2.75, 0), u, 0.18, "#8d939a");
  for (let i = 0; i < 3; i++) { // crates of empty bottles stacked by the door
    add(box(0.45, 0.32, 0.35, 0, 0.16 + i * 0.32, 0), u + w / 2 + 0.45, 0.45, i % 2 ? "#f2c230" : "#c8102e");
    for (let k = 0; k < 4; k++) add(cyl(0.035, 0.035, 0.12, -0.12 + (k % 2) * 0.24, 0.32 + i * 0.32 + 0.06, -0.08 + Math.floor(k / 2) * 0.16), u + w / 2 + 0.45, 0.45, "#5a3a25");
  }
  const [cx, cz] = P(u, 0.42);
  blockRect(col, cx, cz, rot, -w / 2, w / 2 + 0.75, -0.35, 0.35, "counter");
  const [sx, sz] = P(u, 0.07);
  atlas.add("shop:" + sign, 768, 128, drawPainted(sign, "", "#f6d743", "#c8102e", "#1f4f8f"), w + 0.2, 0.75, sx, 3.15, sz, rot);
  // (between the ground floor's windows and the first floor's)
  if (side) atlas.add("shopside:" + side.text, 512, 160, drawPainted(sign, side.text, "#ffffff", "#2f6db5", "#c8102e"), 4.2, 1.3, side.x, 3.5, side.z, side.rot);
}

/** The shop signs painted by hand (task 2): a painted board with the name, as drawPainted, on its own canvas (the
 *  same size as Maple Harbor's printed board; with a smaller line under the name, a taller one: 768 × 256). */
export function paintedSignTexture(text: string, bg: string, fg: string, edge: string, sub = "") {
  const cv = document.createElement("canvas");
  cv.width = 768; cv.height = sub ? 256 : 160;
  drawPainted(text, sub, bg, fg, edge)(cv.getContext("2d")!, cv.width, cv.height);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  // (its words, for the dev tools: src/dev/signAudit.ts)
  t.name = text;
  t.anisotropy = 16;
  return t;
}

// ------------------------------------------------------------------------------------------------ the last details

/** A huacal: a crate of wooden slats (two rows), open at the top, its bottom at (x, y, z) in the frame of `add`; the
 *  top layer of `fruit` (a colour, or none) in it. */
function huacal(add: (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => void, x: number, y: number, z: number, fruit: string | null, r: () => number) {
  const w = 0.52, d = 0.36, h = 0.3, wood = "#cfa86e", dark = "#9c7a48";
  add(box(w, 0.02, d, x, y + 0.01, z), dark);
  for (const k of [0, 1]) {
    const yy = y + 0.07 + k * (h - 0.12);
    for (const s of [-1, 1]) {
      add(box(w, 0.05, 0.016, x, yy, z + s * (d / 2 - 0.008)), wood);
      add(box(0.016, 0.05, d, x + s * (w / 2 - 0.008), yy, z), wood);
    }
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.035, h, 0.035, x + sx * (w / 2 - 0.02), y + h / 2, z + sz * (d / 2 - 0.02)), dark);
  if (!fruit) return;
  add(box(w - 0.04, 0.02, d - 0.04, x, y + h - 0.07, z), dark); // what's under the top layer
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) {
    const g = new THREE.OctahedronGeometry(fruit === "#3f9b2f" ? 0.05 : 0.065, 0).translate(x - 0.18 + i * 0.12 + (r() - 0.5) * 0.02, y + h - 0.02 + r() * 0.03, z - 0.11 + k * 0.11);
    add(g, fruit);
  }
}

/** In front of the mercado, where Maple Harbor's supermarket keeps its shopping carts (task: the last details): stacks
 *  of huacales of tomatoes, oranges, limes and chiles against the wall, a diablito (a red hand truck) leaning by them
 *  with two crates on its nose, and a cargo tricycle with its box full of crates, parked along the front. `P(u, v)`
 *  and `rot` as for houseFront (u along the front from the door, v out from the wall). */
export function mercadoFront(parts: Part[], col: Colliders, P: (u: number, v: number) => [number, number], rot: number) {
  const r = rand(91);
  /** Parts made round (0, 0) with their front to the street, placed at P(u, v), turned `turn` more. */
  const at = (u: number, v: number, turn = 0) => (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => { const [x, z] = P(u, v); parts.push([place(g.rotateY(turn), x, z, rot), c]); };
  const TOMATO = "#d62828", ORANGE = "#f77f00", LIME = "#3f9b2f", CHILE = "#2d6a1f", MANGO = "#f4b400";
  // the stacks against the wall: three, two and one crates high, and one in front
  ([[-7.75, 0.3, 3, ORANGE, 0.05], [-7.18, 0.3, 2, TOMATO, -0.04], [-6.6, 0.3, 1, LIME, 0.06], [-7.0, 0.75, 1, CHILE, 0.3], [-6.45, 0.74, 1, MANGO, -0.2]] as [number, number, number, string, number][])
    .forEach(([u, v, n, fruit, turn]) => { for (let i = 0; i < n; i++) huacal(at(u, v, turn + (i % 2) * 0.06), 0, i * 0.3, 0, i === n - 1 ? fruit : null, r); });
  // The fruit makes the tops uneven. Use the highest crate and its produce for clearance.
  blockRect(col, ...P(-7.1, 0.55), rot, -1.0, 1.0, -0.45, 0.45).vault = 0.975;
  // the diablito: two rails on two wheels, its nose plate on the ground, leaning back against the wall, two crates on it
  {
    const lean: Part[] = [];
    const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => lean.push([g, c]);
    const RED = "#c8102e", BLACK = "#26292e";
    for (const s of [-1, 1]) add(box(0.04, 1.3, 0.04, s * 0.21, 0.69, -0.02), RED);
    for (const y of [0.45, 0.9, 1.3]) add(box(0.46, 0.035, 0.03, 0, y, -0.02), RED);
    add(new THREE.TorusGeometry(0.13, 0.025, 4, 10, Math.PI).rotateZ(0).translate(0, 1.34, -0.02), RED); // the handle
    add(box(0.46, 0.02, 0.24, 0, 0.03, 0.1), "#8d939a"); // the nose plate
    huacal(add, 0, 0.04, 0.2, TOMATO, r);
    huacal(add, 0, 0.35, 0.2, LIME, r);
    const tilt = new THREE.Matrix4().makeRotationX(-0.3);
    const [x, z] = P(-5.75, 0.45);
    for (const [g, c] of lean) parts.push([place(g.applyMatrix4(tilt).translate(0, 0.06, 0), x, z, rot), c]);
    for (const s of [-1, 1]) parts.push([place(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12).rotateZ(Math.PI / 2).translate(s * 0.27, 0.13, -0.12), x, z, rot), BLACK]);
    blockRect(col, x, z, rot, -0.35, 0.35, -0.4, 0.45).vault = 1.5;
  }
  // the cargo tricycle: a blue box on two front wheels, the rider's seat and a wheel behind, crates in the box; it
  // stands along the front, its box towards the corner
  {
    const add = at(-4.0, 1.25, Math.PI / 2);
    const BLUE = "#2f6db5", BLACK = "#26292e";
    add(box(0.95, 0.06, 0.85, 0, 0.62, 0.55), "#8d939a"); // the box's floor
    for (const s of [-1, 1]) add(box(0.04, 0.3, 0.85, s * 0.46, 0.79, 0.55), BLUE);
    for (const s of [-1, 1]) add(box(0.95, 0.3, 0.04, 0, 0.79, 0.55 + s * 0.41), BLUE);
    for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.28, 0.045, 6, 14).rotateY(Math.PI / 2).translate(s * 0.52, 0.3, 0.55), BLACK);
    add(new THREE.TorusGeometry(0.3, 0.045, 6, 14).rotateY(Math.PI / 2).translate(0, 0.32, -0.95), BLACK);
    add(box(0.05, 0.05, 1.15, 0, 0.55, -0.4), BLUE); // the frame
    add(box(0.05, 0.55, 0.05, 0, 0.8, -0.62), BLUE);
    add(box(0.24, 0.07, 0.3, 0, 1.1, -0.64), "#1d1d1d"); // the seat
    add(box(0.05, 0.4, 0.05, 0, 0.95, 0.1), BLUE);
    add(box(0.62, 0.04, 0.04, 0, 1.15, 0.1), BLACK); // the handlebar
    huacal(add, -0.2, 0.65, 0.35, TOMATO, r);
    huacal(add, 0.22, 0.65, 0.74, ORANGE, r);
    huacal(add, 0.22, 0.65, 0.35, null, r);
    huacal(add, 0.22, 0.95, 0.35, MANGO, r);
    const [x, z] = P(-4.0, 1.25);
    blockRect(col, x, z, rot + Math.PI / 2, -0.62, 0.62, -1.3, 1.02);
  }
}

/** The service's own colours (Correos de México: rosa mexicano and lime green, since 2008). */
const drawBuzon: Draw = (x, w, h) => {
  x.fillStyle = "#ffffff"; roundRect(x, 2, 2, w - 4, h - 4, h * 0.12); x.fill();
  x.lineWidth = 5; x.strokeStyle = "#e4007c"; roundRect(x, 6, 6, w - 12, h - 12, h * 0.1); x.stroke();
  x.fillStyle = "#e4007c"; x.textAlign = "center"; x.textBaseline = "middle";
  const { size: s } = fit(x, "BUZÓN", h * 0.42, w * 0.8);
  x.font = `900 ${s}px ${FONT}`; x.fillText("BUZÓN", w / 2, h * 0.4);
  const { size: s2 } = fit(x, "Correos de México", h * 0.2, w * 0.82, FONT, "800");
  x.fillStyle = "#5f6b2d"; x.font = `800 ${s2}px ${FONT}`; x.fillText("Correos de México", w / 2, h * 0.76);
};

/** A Correos de México buzón where Maple Harbor's post office has its blue mailbox: a box in rosa mexicano on a grey
 *  post, a lime-green rounded top and band, the slot, and its plate ("BUZÓN · Correos de México"). Its foot at (x, z),
 *  the slot facing `rot`. (The collider is the old mailbox's.) */
export function buzon(parts: Part[], atlas: SignAtlas | null, x: number, z: number, rot: number) {
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  const PINK = "#e4007c", LIME = "#9bc53d", GREY = "#5f6368";
  add(box(0.42, 0.04, 0.36, 0, 0.02, 0), GREY);
  add(box(0.2, 0.74, 0.2, 0, 0.4, 0), GREY);
  add(box(0.58, 0.74, 0.46, 0, 1.13, 0), PINK);
  add(box(0.62, 0.07, 0.5, 0, 0.79, 0), LIME);
  add(new THREE.CylinderGeometry(0.25, 0.25, 0.6, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).scale(1, 0.55, 0.96).translate(0, 1.5, 0), LIME);
  add(box(0.36, 0.04, 0.03, 0, 1.38, 0.235), "#2a2a2a"); // the slot
  add(box(0.42, 0.012, 0.05, 0, 1.415, 0.238), "#c2006a");
  if (!atlas) {
    // (in a room, which has no sign atlas: the plate without its words)
    add(box(0.46, 0.23, 0.012, 0, 1.1, 0.236), "#ffffff");
    add(box(0.38, 0.08, 0.014, 0, 1.14, 0.237), PINK);
    return;
  }
  const o = new THREE.Vector3(0, 0, 0.237).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  atlas.add("buzon", 256, 128, drawBuzon, 0.46, 0.23, x + o.x, 1.1, z + o.z, rot);
}

/** The backyard party's walls in the Mexican way (s63), where Maple Harbor has a white picket fence: a block wall (a
 *  barda) painted in `look.wall` over a darker base, with a cap and pillars, along the back (z bz+6.5) and the sides
 *  (x bx±8) of the yard, open on the east side between z gate0 and gate1, where a metal gate's two leaves stand open
 *  against the yard. Balloons on strings from the gate's pillars. The colliders are town.ts's (the fence's). */
export function bardaYard(parts: Part[], col: Colliders, bx: number, bz: number, gate0: number, gate1: number, look: { wall: string; base: string; cap: string; gate: string }, balloons: [number, number, number][]) {
  const H = 1.85, T = 0.2;
  /** A stretch of wall from (xa, za) to (xb, zb) (along x or along z). */
  const wall = (xa: number, za: number, xb: number, zb: number) => {
    const alongX = za === zb, len = Math.abs(alongX ? xb - xa : zb - za), cx = (xa + xb) / 2, cz = (za + zb) / 2;
    const g = (w: number, h: number, y: number) => alongX ? box(len, h, w, cx, y, cz) : box(w, h, len, cx, y, cz);
    parts.push([g(T, H - 0.3, 0.3 + (H - 0.3) / 2), look.wall], [g(T + 0.02, 0.3, 0.15), look.base], [g(T + 0.1, 0.07, H + 0.035), look.cap]);
    // pillars every 3 m or so
    const n = Math.max(1, Math.round(len / 3));
    for (let i = 0; i <= n; i++) {
      const f = i / n, px = xa + (xb - xa) * f, pz = za + (zb - za) * f;
      parts.push([box(0.34, H + 0.1, 0.34, px, (H + 0.1) / 2, pz), alongX && i % 2 === 1 ? "#559F92" : look.wall],
        [box(0.4, 0.08, 0.4, px, H + 0.14, pz), look.cap]);
    }
  };
  wall(bx - 8, bz + 6.5, bx + 8, bz + 6.5);
  wall(bx - 8, bz - 5.5, bx - 8, bz + 6.5);
  wall(bx + 8, bz - 5.5, bx + 8, gate0);
  wall(bx + 8, gate1, bx + 8, bz + 6.5);
  // the gate: two leaves of sheet metal below and bars above, swung open into the yard against nothing
  const lw = (gate1 - gate0) / 2 - 0.12;
  for (const [hz, s] of [[gate0 + 0.06, 1], [gate1 - 0.06, -1]] as [number, number][]) {
    const x0 = bx + 8 - 0.2, xm = x0 - lw / 2;
    parts.push([box(lw, 0.8, 0.04, xm, 0.55, hz), look.gate]); // the sheet
    for (const y of [0.13, 0.96, 1.7]) parts.push([box(lw, 0.05, 0.05, xm, y, hz), look.gate]);
    for (const xx of [x0, x0 - lw]) parts.push([box(0.06, 1.62, 0.06, xx, 0.92, hz), look.gate]);
    for (let i = 1; i < 8; i++) parts.push([box(0.025, 0.74, 0.025, x0 - (i / 8) * lw, 1.33, hz), look.gate]);
    for (let i = 1; i < 8; i++) parts.push([new THREE.ConeGeometry(0.04, 0.1, 4).translate(x0 - (i / 8) * lw, 1.77, hz), look.gate]);
    col.addBox(xm, hz + s * 0.02, lw, 0.12);
  }
  // the balloons' strings, from the pillars' tops
  for (const [x, y, z] of balloons) {
    const gz = Math.abs(z - gate0) < Math.abs(z - gate1) ? gate0 : gate1;
    const a = new THREE.Vector3(bx + 8, H + 0.2, gz), b = new THREE.Vector3(x, y - 0.3, z), len = a.distanceTo(b);
    const g = new THREE.CylinderGeometry(0.006, 0.006, len, 3).translate(0, len / 2, 0);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize())).translate(a.x, a.y, a.z);
    parts.push([g, "#f4f1ea"]);
  }
}

// ------------------------------------------------------------------------------------------- the cenote and the ruins

const LIMESTONE = ["#d8cfb8", "#c9bfa6", "#b8ad93", "#e2dac6"];
/** A limestone boulder: a lumpy low-poly stone `s` across at (x, y, z), squashed by `sy`. */
function stone(parts: Part[], r: () => number, x: number, y: number, z: number, s: number, sy: number, colour?: string) {
  parts.push([new THREE.IcosahedronGeometry(s / 2, 0).scale(1 + r() * 0.3, sy, 1 + r() * 0.3).rotateY(r() * Math.PI).translate(x, y, z), colour ?? LIMESTONE[Math.floor(r() * LIMESTONE.length)]]);
}
/** A clump of jungle: two or three green blobs. */
function jungle(parts: Part[], r: () => number, x: number, y: number, z: number, s: number) {
  const greens = ["#3f7d3a", "#4f9a3e", "#2f6b33", "#5aa83c"];
  for (let i = 0; i < 3; i++) parts.push([new THREE.IcosahedronGeometry(s * (0.55 + r() * 0.35), 0).scale(1, 0.8, 1).translate(x + (r() - 0.5) * s, y + s * 0.4 + r() * s * 0.3, z + (r() - 0.5) * s), greens[Math.floor(r() * greens.length)]]);
}

/** A coconut palm for the far scenery (the cenote's rim, the ruins), merged with it: a trunk of six segments leaning
 *  `lean` (the top's offset as a share of the height) towards `dir` (radians, 0: +x), curving out more near the top,
 *  a crown of nine drooping fronds, coconuts under them. About 200 triangles. */
function farPalm(parts: Part[], r: () => number, x: number, z: number, h: number, dir: number, lean: number) {
  const dx = Math.cos(dir), dz = Math.sin(dir), N = 6, up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion();
  const at = (t: number) => new THREE.Vector3(x + dx * lean * h * t * t, h * t, z + dz * lean * h * t * t);
  for (let i = 0; i < N; i++) {
    const A = at(i / N), B = at((i + 1) / N), v = B.clone().sub(A), t = i / N;
    q.setFromUnitVectors(up, v.clone().normalize());
    parts.push([new THREE.CylinderGeometry(0.16 - t * 0.05, 0.2 - t * 0.05, v.length() + 0.04, 6, 1, true).applyQuaternion(q).translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2), i % 2 ? "#8b6a4f" : "#9a7a5c"]);
  }
  const T = at(1);
  for (let k = 0; k < 9; k++) {
    const a = (k / 9) * Math.PI * 2 + r() * 0.4, len = 2.6 + r() * 0.8, droop = 0.25 + (k % 3) * 0.22;
    const f = new THREE.ConeGeometry(0.42, len, 4, 1).translate(0, len / 2, 0).scale(1, 1, 0.16).rotateX(Math.PI / 2 + droop).rotateY(a).translate(T.x, T.y, T.z);
    parts.push([f, ["#3f8f3a", "#4fa64a", "#57b04f"][k % 3]]);
  }
  for (let i = 0; i < 4; i++) parts.push([new THREE.OctahedronGeometry(0.17, 0).translate(T.x + Math.cos(i * 1.6) * 0.25, T.y - 0.3, T.z + Math.sin(i * 1.6) * 0.25), i % 2 ? "#6b4a2b" : "#6f8a2f"]);
}

/** Adjoining facets at the swim surface, with the old 36-sided lip falling to the beach's waterline. */
export function cenoteWater(parts: Part[], x: number, z: number) {
  type Point = [number, number];
  const inside = GROUNDS.R - 0.3, outside = GROUNDS.R + 0.5;
  const face = (points: Point[], color: string, holes: Point[][] = []) =>
    parts.push([groundFace(points, holes).translate(x, 0.04, z), color]);
  // Each bank owns its segment of the rim. The foam fits into cutouts at the same height as the shelf.
  const bank = (first: number, last: number, inland: Point[], color: string, holes: Point[][] = []) => {
    const arc: Point[] = [], lip: number[] = [], indices: number[] = [];
    for (let i = first; i <= last; i++) {
      const angle = ((i + 36) % 36) * Math.PI / 18, c = Math.cos(angle), s = Math.sin(angle);
      arc.push([inside * c, inside * s]);
      lip.push(inside * c, 0.04, inside * s, outside * c, 0.03, outside * s);
      if (i > first) {
        const a = (i - first - 1) * 2;
        indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    face([...arc, ...inland], color, holes);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(lip, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    parts.push([g.translate(x, 0, z), color]);
  };
  // Each contour ends on the shore. Only the eastern third opens onto the pale shelf.
  const contours: { edge: number; across: Point[] }[] = [
    { edge: 6, across: [[4.55, -2.6], [2.95, -1.55], [2.35, -0.65], [2.65, 0.15],
      [2.9, 0.9], [3.2, 1.65], [4.65, 2.8]] },
    { edge: 9, across: [[0.75, -2.6], [-0.35, -1.45], [0.25, -0.8], [0.65, 0.15],
      [0.1, 1.05], [0.6, 1.66], [1.4, 2.9]] },
    { edge: 13, across: [[-3.75, -2.5], [-3.0, -1.5], [-3.25, -0.7], [-3.55, 0.45],
      [-2.85, 1.25], [-3.12, 1.73], [-3.25, 3.1]] },
  ];
  const [shelf, , deep] = contours;
  const foam: Point[] = [[3.03, -0.48], [2.925, -0.31], [2.88, -0.08], [2.894, 0.18], [3.022, 0.48],
    [2.991, 0.145], [2.985, -0.085], [2.999, -0.29]];
  const tubeRipple: Point[] = [[-1.08, 1.77], [-0.91, 1.91], [-0.824, 2.08], [-0.81, 2.25], [-0.91, 2.49], [-1.02, 2.68],
    [-0.984, 2.47], [-0.917, 2.24], [-0.93, 2.05], [-1.0, 1.90]];
  bank(-6, -3, [shelf.across[0]], "#80BFB1");
  bank(-3, 3, [...shelf.across].reverse(), "#88C6B9", [foam]);
  bank(3, 6, [shelf.across.at(-1)!], "#85C2B5");
  for (const stroke of [foam, tubeRipple]) face(stroke, "#C2E1D2");
  const tones = [["#69AFA7", "#70B4A9", "#76B8AD"], ["#529B98", "#63ABA4", "#5AA39F"]];
  for (let i = 0; i < tones.length; i++) {
    const east = contours[i], west = contours[i + 1], [north, middle, south] = tones[i];
    bank(-west.edge, -east.edge, [east.across[0], west.across[0]], north);
    // Short, staggered joins follow the step shelf, with small hue changes across the broad water facets.
    for (let k = 1; k < east.across.length; k++) {
      const color = k % 3 === 0 ? middle : k % 2 ? north : south;
      face([west.across[k - 1], east.across[k - 1], east.across[k], west.across[k]], color,
        i === 1 && k === 6 ? [tubeRipple] : []);
    }
    bank(east.edge, west.edge, [west.across.at(-1)!, east.across.at(-1)!], south);
  }
  bank(deep.edge, 36 - deep.edge, deep.across, "#216C72");
}

/** A cenote in the meadow west of town (TOWN.md task 8; graphics round 6), seen from the end of avenida Juárez 25–40 m
 *  away: turquoise water at the foot of a curved limestone cliff round its far side (west), high in the middle and
 *  leaning out over the water at the top, a dark cave mouth in it, a curtain of hanging roots and vines from its lip to
 *  the water, ferns and the selva on top; on the town's side (east) a raised rim of stones and a wooden deck over it with
 *  a rail and steps down into the water, inner tubes and a line of buoys on the water; coconut palms leaning over it; the
 *  taquilla's palapa with its painted sign facing the town; a sacbé (a white limestone path with an edge of stones) out
 *  across the meadow from the mirador to the deck. One part of the town's merged meshes (the one that casts no shadow:
 *  it is seen from afar, beyond the town's edge); nothing to walk on. */
export function cenote(parts: Part[], atlas: SignAtlas, { x, z, sign, open, guide }: NonNullable<TownTheme["cenote"]>, boards?: MergedBoards) {
  const r = rand(808);
  const R = GROUNDS.R;
  cenoteWater(parts, x, z);
  // the cliff round the far side (west), highest in the middle, its top rows leaning in over the water
  const top = (k: number) => 3.4 + k * 2.4;
  for (let i = 0; i <= 18; i++) {
    const a = Math.PI * 0.42 + (i / 18) * Math.PI * 1.16; // from the north-west round to the south-west
    const k = Math.sin((i / 18) * Math.PI), T = top(k);
    for (const [rr, f, sz] of [[R + 1.0, 0.12, 2.3], [R + 1.4, 0.4, 2.2], [R + 0.9, 0.66, 1.9], [R + 0.25, 0.9, 1.7]] as [number, number, number][]) {
      // (the bottom row wet and dark, moss here and there higher up)
      // (grounds.ts El Salto: where its ledge lies on the cliff's top, the top row is left out; the stone is still
      // drawn from the random numbers, so the rest of the cliff is as it was)
      const before = parts.length;
      stone(parts, r, x + Math.cos(a) * rr, T * f, z + Math.sin(a) * rr, sz + r() * 0.7, 0.85, f < 0.2 ? ["#9a9179", "#8e8670"][i % 2] : (i * 7 + f * 10) % 5 < 1 ? "#93a06a" : undefined);
      if (open && f > 0.6 && GROUNDS.atLedge(a, 0.3)) parts.length = before;
    }
    if (i % 2 === 0) { const before = parts.length; jungle(parts, r, x + Math.cos(a) * (R + 2.4), T + 0.2, z + Math.sin(a) * (R + 2.4), 1.7 + r()); if (open && (GROUNDS.atLedge(a, 0.75) || Math.abs(a - 0.68 * Math.PI) < 0.2)) parts.length = before; }
    // the hanging roots and vines in bunches under the lip where the cliff is high: a few down to the water, most
    // ending on the way, a vine with its leaves among them
    if (k > 0.3 && i % 2 === 1 && !(open && GROUNDS.atLedge(a, 0.4))) {
      const a0 = a + (r() - 0.5) * 0.1, n = 3 + Math.floor(r() * 3);
      for (let m = 0; m < n; m++) {
        const aa = a0 + (m - n / 2) * 0.035, rr = R - 0.25 - r() * 0.45, y1 = T * 0.9, y0 = m === 0 ? 0.12 : y1 * (0.25 + r() * 0.6);
        const vine = m === n - 1;
        parts.push([box(vine ? 0.06 : 0.035, y1 - y0, vine ? 0.06 : 0.035, x + Math.cos(aa) * rr, (y0 + y1) / 2, z + Math.sin(aa) * rr), vine ? "#3f7d3a" : ["#5a4232", "#4a3628", "#6b5040"][m % 3]]);
        if (vine) for (let l = 0; l < 4; l++) parts.push([box(0.26, 0.16, 0.05, x + Math.cos(aa) * (rr - 0.05), y0 + (y1 - y0) * (0.1 + l * 0.25), z + Math.sin(aa) * (rr - 0.05)).rotateY(0), ["#4f9a3e", "#5aa83c"][l % 2]]);
      }
    }
  }
  // the cave's dark mouth, under the cliff's highest part
  parts.push([new THREE.CircleGeometry(2.0, 16, 0, Math.PI).scale(1.25, 1.0, 1).rotateY(Math.PI / 2).translate(x - R + 0.45, 0.04, z), "#2a4446"]);
  parts.push([new THREE.CircleGeometry(1.7, 16, 0, Math.PI).scale(1.2, 0.95, 1).rotateY(Math.PI / 2).translate(x - R + 0.5, 0.04, z), "#0e1a1c"]);
  for (const [oz, oy, sz] of [[-2.3, 0.7, 1.4], [2.3, 0.7, 1.4], [-1.4, 2.0, 1.3], [1.4, 2.0, 1.3], [0, 2.35, 1.5]] as [number, number, number][]) stone(parts, r, x - R + 0.15, oy, z + oz, sz, 0.8);
  // the raised rim on the town's side, the deck's gap in it
  for (let i = 0; i < 15; i++) {
    const a = -Math.PI * 0.58 + (i / 14) * Math.PI * 1.16;
    if (Math.abs(a) < 0.26) continue; // the deck
    // (grounds.ts: the beach and the rock steps go down between the stones)
    const before = parts.length;
    stone(parts, r, x + Math.cos(a) * (R + 0.7), 0.3, z + Math.sin(a) * (R + 0.7), 1.4 + r() * 0.6, 0.55);
    if (i % 3 === 0) jungle(parts, r, x + Math.cos(a) * (R + 1.9), 0, z + Math.sin(a) * (R + 1.9), 0.9 + r() * 0.4);
    if (open && GROUNDS.inGap(a)) parts.length = before;
  }
  // the deck over the rim, its rail, the steps down into the water
  const WOOD = "#8a6a4a", DARK = "#6b4f36", dx = x + R + 0.4;
  parts.push([box(3.2, 0.12, 2.6, dx, 0.8, z), WOOD]);
  for (let i = 0; i < 6; i++) parts.push([box(0.03, 0.125, 2.6, dx - 1.5 + i * 0.6, 0.81, z), DARK]); // the boards' joints
  for (const [px, pz] of [[1.4, 1.15], [1.4, -1.15], [-1.4, 1.15], [-1.4, -1.15]]) parts.push([box(0.14, 0.8, 0.14, dx + px, 0.4, z + pz), DARK]);
  for (let i = 0; i < 4; i++) parts.push([box(0.42, 0.08, 1.2, dx - 1.8 - i * 0.4, 0.62 - i * 0.17, z), WOOD]);
  // (and on under the water, where one walks in: CENOTE_WALK) three steps up onto the deck from the sacbé
  for (let i = 0; i < 3; i++) parts.push([box(0.42, 0.08, 1.2, dx - 3.4 - i * 0.4, -0.06 - i * 0.17, z), DARK]);
  for (let i = 0; i < 3; i++) parts.push([box(0.46, 0.22 * (3 - i), 1.5, dx + 1.82 + i * 0.44, 0.11 * (3 - i), z), i % 2 ? DARK : WOOD]);
  for (const s of [-1, 1]) {
    for (const px of [-1.5, -0.5, 0.5, 1.5]) parts.push([box(0.07, 0.95, 0.07, dx + px, 1.32, z + s * 1.25), DARK]);
    parts.push([box(3.1, 0.07, 0.07, dx, 1.78, z + s * 1.25), DARK]);
  }
  // on the water: three inner tubes, a line of buoys across
  for (const [ox, oz, c] of [[-1.6, 2.2, "#f2c14e"], [-3.4, -1.4, "#e45b7f"], [0.6, -2.8, "#ff8c42"]] as [number, number, string][]) {
    parts.push([new THREE.TorusGeometry(0.42, 0.16, 6, 12).rotateX(Math.PI / 2).translate(x + ox, 0.1, z + oz), c]);
  }
  for (let i = 0; i <= 10; i++) {
    const t = i / 10, bx = x + R - 1.0 - t * (2 * R - 2.4), bz = z - 3.6 + Math.sin(t * Math.PI) * 0.6;
    parts.push([new THREE.SphereGeometry(0.13, 6, 4).translate(bx, 0.1, bz), i % 2 ? "#ffffff" : "#e63946"]);
    if (i < 10) parts.push([box((2 * R - 2.4) / 10, 0.02, 0.02, bx - (2 * R - 2.4) / 20, 0.1, bz), "#f4f1ea"]);
  }
  // coconut palms on the rim leaning over the water, and two by the taquilla
  for (const [px, pz, h, lean] of [[x + 2.5, z + R + 1.6, 8.5, 0.32], [x + 0.5, z - R - 1.8, 9.5, 0.28], [x - 3.5, z + R + 0.8, 10, 0.22], [x + R + 7.5, z + 7.5, 8, 0.12], [x + R + 3.2, z - 5.5, 9, 0.16]] as [number, number, number, number][]) {
    farPalm(parts, r, px, pz, h, Math.atan2(z - pz, x - px) + (r() - 0.5) * 0.5, lean);
  }
  // the taquilla's palapa where the entrance is paid, and the sign on two posts facing the town
  const hx = x + R + 4.8, hz = z + 4.6;
  for (const [px, pz] of [[1.4, 1.2], [1.4, -1.2], [-1.4, 1.2], [-1.4, -1.2]]) parts.push([cyl(0.09, 0.11, 2.6, hx + px, 1.3, hz + pz, 6), WOOD]);
  if (guide) {
    // The east post's fish board and the dry talk mark share the cenote's scenery mesh.
    const east = (g: THREE.BufferGeometry) => place(g, hx + 1.5, hz + 1.2, Math.PI / 2);
    const cream = "#fff4dc", teal = "#137d79";
    parts.push(
      [east(box(0.50, 0.34, 0.04, 0, 1.38, 0)), cream],
      [east(new THREE.CircleGeometry(1, 12).scale(0.135, 0.08, 1).translate(0.034, 1.38, 0.025)), teal],
      [east(new THREE.CircleGeometry(0.095, 3).translate(-0.135, 1.38, 0.025)), teal],
      [east(new THREE.CircleGeometry(0.013, 8).translate(0.1, 1.40, 0.026)), cream],
      [new THREE.RingGeometry(0.31, 0.39, 16).rotateX(-Math.PI / 2).translate(guide.ax, 0.02, guide.az), teal],
    );
  }
  parts.push([box(2.2, 1.0, 0.55, hx + 0.6, 0.5, hz), "#2a9d8f"], [box(2.3, 0.06, 0.65, hx + 0.6, 1.03, hz), "#c08a52"]);
  // Broad palm courses share the original hip's slope and outline. Narrow overlaps shade each course.
  const courses = [0, 0.06, 0.35, 0.39, 0.69, 0.73, 1];
  const straw = ["#765c3b", "#a5814d", "#765c3b", "#987344", "#765c3b", "#a5814d"];
  for (let i = 0; i < courses.length - 1; i++) {
    const low = courses[i], high = courses[i + 1];
    parts.push([new THREE.CylinderGeometry(2.7 * (1 - high), 2.7 * (1 - low), 1.6 * (high - low), 4, 1, true)
      .rotateY(Math.PI / 4).scale(1.15, 1, 1).translate(hx, 2.55 + 0.8 * (low + high), hz), straw[i]]);
  }
  parts.push([new THREE.CircleGeometry(2.7, 4).rotateX(Math.PI / 2).rotateY(Math.PI / 4)
    .scale(1.15, 1, 1).translate(hx, 2.55, hz), "#765c3b"]);
  // The short east end remains visible beside Inés in the tall crop.
  for (const y of [0.14, 0.86]) {
    for (const side of [-1, 1]) {
      parts.push([new THREE.PlaneGeometry(2.2, 0.045).rotateY(side < 0 ? Math.PI : 0)
        .translate(hx + 0.6, y, hz + side * 0.277), "#e5d3ab"]);
    }
    parts.push([new THREE.PlaneGeometry(0.55, y > 0.5 ? 0.12 : 0.045).rotateY(Math.PI / 2)
      .translate(hx + 1.702, y > 0.5 ? 0.94 : y, hz), "#E5D3AB"]);
  }
  parts.push([new THREE.ConeGeometry(0.6, 0.6, 4).rotateY(Math.PI / 4).translate(hx, 4.25, hz), THATCH_DARK]);
  for (const i of [1, 2]) parts.push([box(0.42, 0.6, 0.06, hx - 1.2 + i * 0.5, 1.6, hz - 1.25), i === 1 ? "#e63946" : "#2a9d8f"]);
  for (const s of [-1, 1]) {
    const orange = s < 0;
    const vest = (g: THREE.BufferGeometry, ink: string) => {
      parts.push([g.rotateY(Math.PI / 2 - s * 0.13)
        .translate(hx + (orange ? 0.72 : 1.13), orange ? 2.08 : 1.79, hz + (orange ? -1.13 : 0.88)), ink]);
    };
    const profile = new THREE.Shape([[-0.20, -0.30], [0.20, -0.30], [0.23, 0.08],
      [0.15, 0.30], [0.075, 0.30], [0, 0.15], [-0.075, 0.30], [-0.15, 0.30], [-0.23, 0.08]]
      .map(([u, v]) => new THREE.Vector2(u, v)));
    vest(new THREE.ExtrudeGeometry(profile, { bevelEnabled: false, depth: 0.12 }), orange ? "#E66C32" : "#E4AE38");
    for (const u of [-0.105, 0.105]) vest(new THREE.PlaneGeometry(0.17, 0.34)
      .translate(u, -0.055, 0.123), orange ? "#EE8248" : "#F4C55C");
    vest(new THREE.PlaneGeometry(0.41, 0.063).translate(0, -0.17, 0.125), "#414846");
    vest(new THREE.PlaneGeometry(0.042, orange ? 0.32 : 0.58)
      .translate(0, orange ? 0.31 : 0.49, 0.015), "#414846");
  }
  const sx = x + R + 6.2, sz = z - 2.4;
  const entryBoard = boards?.add();
  for (const s of [-1, 1]) parts.push([boardPart(cyl(0.07, 0.07, 2.6, sx, 1.3, sz + s * 1.35, 6), entryBoard), WOOD]);
  parts.push([boardPart(box(0.12, 0.12, 3.0, sx, 2.62, sz), entryBoard), DARK]);
  atlas.add("cenote:" + sign, 512, 192, drawBoard(sign, "Nado · Snorkel · Entrada", "#e9f7f2", "#13808a", "#1f4f8f"), 2.6, 0.98, sx + 0.07, 1.95, sz, Math.PI / 2, false, entryBoard);
  // the sacbé from the mirador across the meadow to the deck: limestone, a stone edge either side, and a branch to the
  // taquilla
  const path = (x0: number, z0: number, x1: number, z1: number, w: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(x1 - x0, z1 - z0);
    parts.push([new THREE.PlaneGeometry(w, L).rotateX(-Math.PI / 2).rotateY(ang).translate((x0 + x1) / 2, 0.035, (z0 + z1) / 2), "#e6dcc3"]);
    const n = Math.floor(L / 1.3);
    for (let i = 0; i <= n; i++) for (const s of [-1, 1]) {
      const t = i / n, ex = x0 + (x1 - x0) * t + Math.cos(ang) * s * (w / 2 + 0.1), ez = z0 + (z1 - z0) * t - Math.sin(ang) * s * (w / 2 + 0.1);
      parts.push([box(0.45 + r() * 0.3, 0.16, 0.3, ex, 0.06, ez).rotateY(0), LIMESTONE[Math.floor(r() * LIMESTONE.length)]]);
    }
  };
  path(-109.6, -6.6, dx + 1.7, z, 2.2);
  path(hx + 2.8, z + 0.6, hx + 1.4, hz - 1.0, 1.4);
  for (const [jx, jz, sj] of [[x + R + 7.5, z + 9.5, 2.4], [x + 2, z + R + 3.4, 2.2], [x + 3, z - R - 3.2, 2.0], [x + R + 8, z - 7, 1.8]] as [number, number, number][]) {
    // (grounds.ts: no clump where the beach's and the rock steps' ways down begin)
    if (open && GROUNDS.inGap(Math.atan2(jz - z, jx - x)) && Math.hypot(jx - x, jz - z) < R + 5) continue;
    jungle(parts, r, jx, 0, jz, sj);
  }
  if (open) GROUNDS.groundsShapes(parts, x, z);
}

/** The cenote one walks down into (theme.ts `cenote.walk`; the engine's swimming is the sea's own, water.ts): the
 *  ground plan and the floors that go with `cenote`'s shapes. From the sacbé's end three steps up onto the deck, along
 *  it between its rails, and down its steps into the water; the pool itself, round, deep in the middle; and what keeps
 *  everyone in: the rim's stones and the cliff all round the water (but where the deck is), the taquilla, the sign's
 *  posts, the palms, and the edge of the clearing round it (the selva and the scrub beyond are looked at, not walked
 *  into). `edge`: the town's west edge (x), where the way out to it begins. */
export function cenoteWalk(col: Colliders, x: number, z: number, edge: number) {
  const R = 6.0, dx = x + R + 0.4, top = 0.86;
  // the water: still, a hand under the deck's lowest step; over three metres deep in the middle (a dive: undersea.ts)
  POOLS.push({ x, z, r: R - 0.1, y: 0.04, depth: 3.4 });
  // the way in, as a floor: up the three steps (east), the deck, down the steps and on under the water to the bed
  const x3 = dx + 3.05, x2 = dx + 1.6, x1 = dx - 1.6, x0 = dx - 4.6;
  FLOORS.push({ x0, x1: x3, z0: z - 1.2, z1: z + 1.2, y: (px) => (px > x2 ? (top * (x3 - px)) / (x3 - x2) : px > x1 ? top : top - ((top + 0.75) * (x1 - px)) / (x1 - x0)) });
  // the deck's rails (a wall each side of it), and the stones and the cliff round the water, open at the deck
  for (const s of [-1, 1]) col.addBox(dx, z + s * 1.32, 3.3, 0.2, "edge");
  const ring = R + 0.75, n = Math.round((2 * Math.PI * ring) / 1.15);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.3) continue;
    col.addCircle(x + Math.cos(a) * ring, z + Math.sin(a) * ring, 0.8, "edge");
  }
  // the taquilla's palapa, the sign's posts, the palms on the clearing
  col.addBox(x + R + 4.8 + 0.3, z + 4.6, 3.4, 2.8, "counter");
  for (const s of [-1, 1]) col.addCircle(x + R + 6.2, z - 2.4 + s * 1.35, 0.15);
  for (const [px, pz, r] of [[x + R + 7.5, z + 7.5, 0.3], [x + R + 3.2, z - 5.5, 0.3], [x + R + 8, z - 7, 1.2], [x + R + 7.5, z + 9.5, 1.5]]) col.addCircle(px, pz, r);
  // the clearing's edge: north and south of the sacbé, and west of it either side of the water
  const n0 = z - 10.5, s0 = z + 9.5, w0 = x + R - 0.6;
  // (`edge`: never something to jump onto, however low the scrub on it: ledges.ts)
  col.addBox((w0 + edge) / 2 - 1, n0 - 0.5, edge - w0 + 2, 1, "edge");
  col.addBox((w0 + edge) / 2 - 1, s0 + 0.5, edge - w0 + 2, 1, "edge");
  // (as far as the ring of stones itself, which crosses this line 4.6 m either side of the middle: ending at 7.4 m
  // left a gap of a metre and a half to walk out through, west into the selva)
  col.addBox(w0 - 0.5, (n0 + z - 5.4) / 2, 1, z - 5.4 - n0, "edge");
  col.addBox(w0 - 0.5, (s0 + z + 5.4) / 2, 1, s0 - z - 5.4, "edge");
}

/** Small Mayan ruins on a rocky point by the sea west of the beach (TOWN.md task 8; graphics round 6), in Tulum's way:
 *  a castillo of three stepped tiers of grey limestone on the rocks, wide stairs up from the land between their
 *  balustrades, the temple on top with three doorways between two columns, a frieze with its niches and the red of its
 *  old stucco, and what is left of its crest; a smaller shrine on a round platform lower on the point; the walled
 *  precinct's wall along the land side, broken, with its gateway towards the beach and a brown sign by it; coconut palms
 *  among the stones; fallen stones. The castillo faces the land (+z).
 *  `walk` (theme.ts `ruins.walk`, 18 Nov 2026): one walks in. The precinct is then a walled lawn on the land in front
 *  of the castillo (RUINS), its gateway in the east wall where the beach ends; the stairs are finer (a step a foot's
 *  length: they are walked up, ruinsWalk) and lead to the landing before the temple's doorways; on the lawn a path of
 *  flagstones, a low platform to jump onto, a stela, the custodian's table, a painter's easel, a stone bench, fallen
 *  drums and the iguanas. The castillo itself, the shrine and the point are as they were. */
export function ruins(parts: Part[], x: number, z: number, atlas?: SignAtlas, walk = false, boards?: MergedBoards, col?: Colliders) {
  const r = rand(919);
  const GREY = ["#c9c1aa", "#b9b09a", "#d6cfbb", "#a9a08a"], DARK = "#3a3530", RED = "#a8553e";
  // the point: big rocks from the shore out into the sea, highest under the castillo
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, d = r() * 8;
    const rx = x + Math.cos(a) * d * 1.15, rz = z - 3.5 + Math.sin(a) * d - r() * 3;
    stone(parts, r, rx, -0.4 + Math.max(0, 2.4 - d * 0.35), rz, 3.6 + r() * 2.8, 0.75, ["#9a9483", "#8d8778", "#a8a190"][i % 3]);
  }
  const add = (g: THREE.BufferGeometry, c: string) => parts.push([g.translate(x, 0, z), c]);
  const cornice = (w: number, d: number, y: number, zc: number) => {
    const moulding = box(w, 0.18, d, 0, y, zc);
    moulding.setIndex(Array.from(moulding.index!.array).filter((_, i) => i < 12 || i >= 18));
    moulding.clearGroups();
    add(moulding, "#9E9279");
    add(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y + 0.094, zc), GREY[2]);
  };
  // the castillo's three tiers, each with a moulding along its top
  for (const [w, h, d, y, zc] of [[13, 1.5, 9.6, 2.35, -3.2], [10, 1.2, 7.6, 3.7, -3.5], [7.6, 1.0, 5.8, 4.8, -3.7]] as [number, number, number, number, number][]) {
    add(box(w, h, d, 0, y, zc), GREY[0]);
    cornice(w + 0.3, d + 0.3, y + h / 2 - 0.09, zc);
  }
  // the stairs up from the land, between two balustrades
  if (walk) {
    const S = RUINS.stairs, N = S.treads, run = (S.foot - S.top) / N, rise = S.rise / N;
    for (let i = 0; i < N; i++) add(box(3.4, 0.3, run + 0.02, 0, (i + 1) * rise - 0.15, S.foot - (i + 0.5) * run), GREY[i % 2 ? 2 : 0]);
  } else for (let i = 0; i < 12; i++) add(box(3.4, 0.44, 0.52, 0, 0.22 + i * 0.44, 5.0 - i * 0.48), GREY[i % 2 ? 2 : 0]);
  for (const s of [-1, 1]) add(box(0.55, 0.9, 7.6, 0, 0, 0).rotateX(0.76).translate(s * 1.98, 2.95, 2.35), GREY[3]);
  // the temple on top: three doorways between two columns, a frieze with three niches, the cornices and the roof
  add(box(6.2, 2.6, 4.2, 0, 6.6, -3.9), GREY[2]);
  for (const dxx of [-1.75, 0, 1.75]) add(box(dxx === 0 ? 1.1 : 0.9, 1.75, 0.1, dxx, 6.18, -1.76), DARK);
  for (const s of [-1, 1]) add(cyl(0.26, 0.28, 1.9, s * 0.88, 6.25, -1.62, 8), GREY[3]);
  cornice(6.6, 4.6, 7.98, -3.9);
  add(box(6.5, 0.6, 4.5, 0, 8.37, -3.9), GREY[0]);
  for (const nx of [-2.0, 0, 2.0]) add(box(0.7, 0.42, 0.1, nx, 8.37, -1.62), DARK);
  cornice(6.8, 4.8, 8.76, -3.9);
  add(box(6.3, 0.3, 4.3, 0, 9.0, -3.9), GREY[0]);
  for (const cx of [-2.2, -0.75, 0.7, 2.1]) add(box(0.55, 0.3 + r() * 0.4, 0.55, cx, 9.3, -3.9), GREY[3]);
  // the old stucco's red, left in patches on the frieze and the doorways' jambs
  const remnant = (outline: [number, number][], u: number, y: number, faceZ: number) =>
    add(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b))))
      .translate(u, y, faceZ + 0.004), RED);
  remnant([[-0.43, -0.16], [-0.14, -0.11], [-0.02, -0.16], [0.43, -0.08], [0.39, 0.09], [0.06, 0.17], [-0.26, 0.13]],
    -2.80, 8.37, -3.9 + 4.5 / 2);
  remnant([[-0.18, -0.26], [0.06, -0.19], [0.18, -0.26], [0.14, 0.11], [0.07, 0.28], [-0.19, 0.19]],
    2.57, 6.72, -3.9 + 4.2 / 2);
  // the weathered corners: stones missing from the tiers
  for (const [bx, by, bz] of [[-6.3, 2.9, 1.3], [6.1, 2.3, -7.6], [4.6, 4.1, 0.0], [-4.8, 4.0, -6.9]]) add(box(0.8, 0.55, 0.8, bx, by, bz), "#8d8778");
  // the shrine lower down on the point, on its round platform
  add(cyl(2.4, 2.6, 1.0, -8.4, 1.3, -8.0, 14), GREY[1]);
  add(box(2.2, 1.7, 1.9, -8.4, 2.65, -8.0), GREY[2]);
  add(box(2.5, 0.25, 2.2, -8.4, 3.62, -8.0), GREY[0]);
  add(box(0.7, 1.0, 0.08, -8.4, 2.3, -7.03), DARK);
  // the precinct's wall along the land (east) side, broken, its gateway (a corbel arch) towards the beach
  for (let i = 0; i < 9; i++) {
    const wz = 9 - i * 2.2, gate = i === 3;
    if (gate && !walk) {
      for (const s of [-1, 1]) add(box(1.4, 2.3, 0.6, 10.5, 1.15, wz + s * 0.85), GREY[1]);
      for (let k = 0; k < 3; k++) add(box(1.4, 0.24, 1.9 - k * 0.45, 10.5, 2.42 + k * 0.24, wz), GREY[k % 2 ? 0 : 2]);
      continue;
    }
    // (walked into: the gateway is further up the wall, on dry land; what was the gateway is a stretch fallen low)
    const h = gate ? 0.9 : 1.2 + r() * 0.8;
    if (walk && i < 3) continue;
    add(box(1.4, h, 2.25, 10.5, h / 2, wz), GREY[(i % 2) * 2]);
    add(box(1.55, 0.14, 2.3, 10.5, h + 0.05, wz), GREY[1]);
  }
  for (let i = 0; i < 5; i++) { const h = 1.0 + r() * 0.8; if (!walk) add(box(2.25, h, 1.4, 9.4 - i * 2.2 - 1.1, h / 2, 10.0), GREY[(i % 2) * 2]); }
  if (walk) ruinsSite(parts, x, z, atlas, boards, col);
  // fallen stones, and the jungle at the land's edge
  for (let i = 0; i < 9; i++) {
    const w = 0.5 + r() * 0.4, d = 0.4 + r() * 0.3, bx = -4 + r() * 12, y = 0.3 + r(), bz = 2.0 + r() * 3.5;
    // The seventh stone lies on the turf immediately in front of the right stair tread.
    add(box(w, 0.35, d, bx, walk && i === 6 ? 0.175 : y, bz).rotateY(r() * 2), GREY[i % 4]);
  }
  for (const [jx, jz, sj] of (walk ? [[-16.0, 6.5, 2.2], [-15.8, 12.5, 2.0], [-10.5, 2.5, 1.9]] : [[-6.5, 6.5, 2.2], [7.0, 7.5, 2.0], [-10.5, 2.5, 1.9]]) as [number, number, number][]) jungle(parts, r, x + jx, 0, z + jz, sj);
  // coconut palms among the stones, leaning out towards the sea
  for (const [px, pz, h, dir] of [[-6.0, 3.0, 9.5, -2.2], [6.8, 4.2, 8.5, -0.9], [8.2, -5.0, 10, -1.2], [-10.2, -3.0, 8, -2.6], walk ? [RUINS.palm[0], RUINS.palm[1], 9, 2.4] : [4.0, 8.2, 9, 0.2]] as [number, number, number, number][]) {
    farPalm(parts, r, x + px, z + pz, h, dir, 0.18 + r() * 0.12);
  }
  // the sign by the gateway, facing the beach (east)
  if (atlas) {
    // (walked into: south of the gateway, which is further up the wall)
    const sx = x + 12.2, sz = z + (walk ? RUINS.gate + 2.9 : 4.4);
    const gateway = boards?.add();
    for (const s of [-1, 1]) parts.push([boardPart(cyl(0.06, 0.06, 2.2, sx, 1.1, sz + s * 1.0, 6), gateway), "#5a3a22"]);
    atlas.add("ruinas", 512, 192, drawBoard("Zona Arqueológica", "Ruinas mayas · Templo del Mar", "#6b4226", "#fff7e6", "#3b2414"), 2.2, 0.82, sx + 0.06, 1.75, sz, Math.PI / 2, false, gateway);
  }
}

/** The ruins one walks into (theme.ts `ruins.walk`): the plan, relative to the temple's x and z. The lawn inside the
 *  walls (`w`…`e`, `n`…`s`: `n` is the kerb above the shore, the walls are 1.4 thick outside these), the gateway's z in
 *  the east wall and half its opening (2 m in all, round a whole metre of the town's way-finding grid: nav.ts
 *  keeps 0.45 m off every wall, and a narrower gateway has no cell to walk through), the stairs (half their width, where they start and end, how high they go), the
 *  landing before the temple's doorways (half its width, its back: the temple's front), and what stands on the lawn. */
export const RUINS = {
  w: -13.0, e: 9.8, n: 5.2, s: 16.6, gate: 7.5, gateHalf: 1.0,
  stairs: { half: 1.7, foot: 5.26, top: -0.54, rise: 5.3, treads: 24 },
  landing: { half: 3.8, back: -1.8 },
  platform: { x: 3.8, z: 13.3, w: 4.4, h: 0.5 },
  stela: { x: -8.6, z: 13.6 }, table: { x: 8.75, z: 10.7 }, easel: { x: -5.9, z: 6.75 }, stool: { x: -6.9, z: 7.7 },
  bench: { x: -12.68, z: 8.8 }, rock: { x: -11.2, z: 6.5 }, drums: [[-5.3, 15.3], [-4.2, 15.8]] as [number, number][],
  palm: [-11.6, 15.3] as [number, number],
};
/** What the ruins open beyond the town's west edge (`edge`: the gateway's passage reaches it), for whoever checks
 *  that nobody gets out (dev/climbAudit.ts). */
export const ruinsBounds = (x: number, z: number, edge: number) => ({ minX: x + RUINS.w - 1.5, maxX: Math.max(edge, x + RUINS.e + 1.5), minZ: z + RUINS.landing.back - 0.2, maxZ: z + RUINS.s + 1.5 });
/** The height underfoot on the castillo's stairs (0 at their foot, the landing's at their top). */
export const ruinsStairY = (dz: number) => { const S = RUINS.stairs; return Math.min(S.rise, Math.max(0, ((S.foot - dz) * S.rise) / (S.foot - S.top))); };

/** The walkable surfaces under the actual treads, landing and enclosed lawn. */
export function ruinsGround(dx: number, dz: number): "stairs" | "landing" | "lawn" | undefined {
  const { stairs, landing, w, e, n, s } = RUINS;
  if (dz >= landing.back && dz <= stairs.top && Math.abs(dx) <= landing.half) return "landing";
  if (dz >= stairs.top && dz <= stairs.foot && Math.abs(dx) <= stairs.half + 0.05) return "stairs";
  if (dx >= w && dx <= e && dz >= n && dz <= s) return "lawn";
}

/** The iguana Rosario points out, relative to the stone. */
export const PEPE = { x: 0.05, y: 0.62, yaw: 0.5, scale: 1.15 };

/** An iguana lying on a stone: body, head, tail, a crest (about 60 triangles), its head towards `rot` (0: +x). */
function iguana(parts: Part[], x: number, y: number, z: number, rot: number, s = 1, colour = "#7f8f5c", headLift = 0) {
  const put = (g: THREE.BufferGeometry, c: string) => parts.push([g.scale(s, s, s).rotateY(-rot).translate(x, y, z), c]);
  put(new THREE.IcosahedronGeometry(1, 0).scale(0.27, 0.075, 0.1).translate(0, 0.08, 0), colour);
  if (headLift) put(box(0.14, 0.066, 0.075, 0, 0, 0).rotateZ(0.35).translate(0.226, 0.125, 0), colour);
  put(new THREE.IcosahedronGeometry(1, 0).scale(0.09, 0.06, 0.07).translate(0.32, 0.12 + headLift, 0), colour);
  put(new THREE.ConeGeometry(0.055, 0.6, 5).rotateZ(Math.PI / 2).translate(-0.52, 0.06, 0), "#6c7a4d");
  for (let i = 0; i < 4; i++) put(box(0.05, 0.05, 0.02, -0.16 + i * 0.1, 0.17, 0), headLift ? "#788c52" : "#59663f");
  if (headLift) for (const side of [-1, 1]) {
    put(new THREE.IcosahedronGeometry(0.022, 0).translate(0.353, 0.153 + headLift, side * 0.048), "#b8a652");
    put(new THREE.IcosahedronGeometry(0.009, 0).translate(0.358, 0.153 + headLift, side * 0.064), "#302c20");
  }
  for (const [lx, lz] of [[0.16, 0.12], [0.16, -0.12], [-0.14, 0.12], [-0.14, -0.12]]) put(box(0.1, 0.035, 0.07, lx, 0.03, lz), "#6c7a4d");
}

/** What stands on the walked precinct's lawn and round it (see `ruins`): the walls with the gateway, the kerb above
 *  the shore, the flagstones, the platform, the stela and its board, the custodian's table, the easel, the bench, the
 *  drums, the iguanas, the jungle behind the walls. All in the far region's merged mesh; its own random draws. */
function ruinsSite(parts: Part[], x: number, z: number, atlas?: SignAtlas, boards?: MergedBoards, col?: Colliders) {
  const q = rand(923), R = RUINS;
  const GREY = ["#c9c1aa", "#b9b09a", "#d6cfbb", "#a9a08a"], DARK = "#3a3530", RED = "#a8553e", WOOD = "#7a5234";
  const add = (g: THREE.BufferGeometry, c: string) => parts.push([g.translate(x, 0, z), c]);
  const solid = (cx: number, cz: number, width: number, depth: number, top: number) => {
    if (col) col.addBox(x + cx, z + cz, width, depth).top = top;
  };
  /** A stretch of wall: its collision box ends at the visible coping. */
  const wall = (cx: number, cz: number, len: number, h: number, alongZ: boolean, k: number) => {
    add(box(alongZ ? 1.4 : len, h, alongZ ? len : 1.4, cx, h / 2, cz), GREY[(k % 2) * 2]);
    const w = alongZ ? 1.55 : len + 0.05, d = alongZ ? len + 0.05 : 1.55;
    add(box(w, 0.14, d, cx, h + 0.05, cz), GREY[1]);
    solid(cx, cz, w, d, h + 0.12);
  };
  // the east wall on the land: from the corner down to the gateway, the gateway, and on to where the old wall goes on
  const ex = R.e + 0.7, top = R.s + 1.4, g1 = R.gate + R.gateHalf + 0.6, g0 = R.gate - R.gateHalf - 0.6;
  for (let i = 0; i < 4; i++) { const len = (top - g1) / 4; wall(ex, top - (i + 0.5) * len, len, 1.3 + q() * 0.7, true, i); }
  wall(ex, (g0 + 3.5) / 2, g0 - 3.5, 1.5, true, 1);
  for (const s of [-1, 1]) {
    const gz = R.gate + s * (R.gateHalf + 0.3);
    const core = box(1.374, 2.5, 0.574, ex, 1.25, gz);
    add(core, "#968F79");
    solid(ex, gz, 1.4, 0.6, 2.5);
    for (const [low, high, ink] of [[0, 0.76, GREY[2]], [0.80, 1.72, GREY[1]], [1.76, 2.5, GREY[2]]] as const) {
      for (const f of [-1, 1]) add(new THREE.PlaneGeometry(0.6, high - low).rotateY(f * Math.PI / 2)
        .translate(ex + f * 0.7, (low + high) / 2, gz), ink);
      add(new THREE.PlaneGeometry(1.4, high - low).rotateY(s > 0 ? Math.PI : 0)
        .translate(ex, (low + high) / 2, gz - s * 0.3), ink);
    }
    add(new THREE.PlaneGeometry(1.4, 2.5).rotateY(s < 0 ? Math.PI : 0)
      .translate(ex, 1.25, gz + s * 0.3), GREY[1]);
  }
  for (let k = 0; k < 3; k++) {
    const depth = 3.2 - k * 0.7, bottom = 2.5 + k * 0.26, height = 0.26;
    add(box(1.4, height, depth, ex, bottom + height / 2, R.gate), GREY[k % 2 ? 0 : 2]);
    if (col) Object.assign(col.addBox(x + ex, z + R.gate, 1.4, depth), { bottom, top: bottom + height });
  }
  // the south wall and the west wall, broken here and there
  const sx0 = R.w - 1.4, sx1 = R.e + 1.4, nS = 11;
  for (let i = 0; i < nS; i++) { const len = (sx1 - sx0) / nS; wall(sx1 - (i + 0.5) * len, R.s + 0.7, len, i === 4 || i === 8 ? 0.75 + q() * 0.2 : 1.2 + q() * 0.8, false, i); }
  for (let i = 0; i < 6; i++) { const len = (top - (R.n - 0.6)) / 6; wall(R.w - 0.7, top - (i + 0.5) * len, len, i === 3 ? 0.8 : 1.1 + q() * 0.8, true, i + 1); }
  // the kerb above the shore, either side of the stairs
  for (const [k0, k1] of [[R.w, -2.3], [2.3, R.e]]) {
    const n = Math.round((k1 - k0) / 1.75), len = (k1 - k0) / n;
    for (let i = 0; i < n; i++) {
      const h = 0.36 + q() * 0.12, cx = k0 + (i + 0.5) * len;
      add(box(len - 0.06, h, 0.6, cx, 0.2, R.n - 0.3), GREY[i % 4]);
      solid(cx, R.n - 0.3, len - 0.06, 0.6, 0.2 + h / 2);
    }
  }
  // the flagstones: from the gateway to the foot of the stairs, and a branch to the stela
  const flags = (ax: number, az: number, bx: number, bz: number) => {
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.12));
    for (let i = 0; i <= n; i++) {
      const fx = ax + ((bx - ax) * i) / n + (q() - 0.5) * 0.25, fz = az + ((bz - az) * i) / n + (q() - 0.5) * 0.25;
      parts.push([new THREE.BoxGeometry(0.8 + q() * 0.25, 0.05, 0.75 + q() * 0.25).rotateY((q() - 0.5) * 0.6).translate(x + fx, 0.03, z + fz), i % 3 ? "#cfc6ad" : "#c2b89e"]);
    }
  };
  flags(R.e - 0.2, R.gate, 0.6, R.gate - 0.3);
  flags(0, R.gate - 1.2, 0, R.stairs.foot + 0.5);
  flags(-0.9, R.gate + 0.5, R.stela.x + 1.6, R.stela.z - 1.6);
  // the platform: low enough to jump onto
  const P = R.platform;
  add(box(P.w - 0.2, P.h - 0.1, P.w - 0.2, P.x, (P.h - 0.1) / 2, P.z), GREY[0]);
  add(box(P.w, 0.12, P.w, P.x, P.h - 0.06, P.z), GREY[2]);
  solid(P.x, P.z, P.w, P.w, P.h);
  // Keep the stone in its visible position and apply its heading about its own centre.
  const [width, height, depth, heading] = [0.9, 0.3, 0.9, 0.02];
  const center = new THREE.Vector3(P.x + P.w / 2 - 0.2, height / 2, P.z + P.w / 2 + 0.5)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), heading);
  add(new THREE.BoxGeometry(width, height, depth).rotateY(heading).translate(center.x, center.y, center.z), "#8d8778");
  if (col) Object.assign(col.addBox(x + center.x, z + center.z, width, depth), { heading, top: height });
  // the stela: a carved slab on its base, its glyph blocks and what is left of its red, a small board beside it
  const T = R.stela;
  add(box(1.3, 0.3, 0.9, T.x, 0.15, T.z), GREY[1]);
  add(box(0.86, 2.2, 0.3, T.x, 1.4, T.z), GREY[2]);
  add(box(0.6, 0.3, 0.3, T.x, 2.62, T.z), GREY[2]);
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) add(box(0.27, 0.27, 0.04, T.x + s * 0.19, 0.78 + i * 0.4, T.z - 0.16), i === 2 && s === 1 ? RED : "#9a917b");
  add(box(0.5, 0.2, 0.04, T.x, 2.42, T.z - 0.16), RED);
  if (atlas) {
    const bx = x + T.x + 1.5, bz = z + T.z - 0.5;
    const stelaBoard = boards?.add();
    parts.push([boardPart(cyl(0.04, 0.04, 0.9, bx, 0.45, bz, 6), stelaBoard), "#5a3a22"]);
    atlas.add("ruinas-estela", 384, 176, drawBoard("Estela 1", "Piedra labrada", "#6b4226", "#fff7e6", "#3b2414"), 0.86, 0.4, bx, 0.98, bz - 0.03, Math.PI, false, stelaBoard);
    // by the stairs: "climb with care"
    const cx = x + 2.9, cz = z + R.stairs.foot + 0.75;
    const stairBoard = boards?.add();
    parts.push([boardPart(cyl(0.04, 0.04, 1.0, cx, 0.5, cz, 6), stairBoard), "#5a3a22"]);
    atlas.add("ruinas-cuidado", 384, 176, drawBoard("Suba con cuidado", "Escalones altos", "#6b4226", "#fff7e6", "#3b2414"), 0.95, 0.44, cx, 1.08, cz + 0.03, 0, false, stairBoard);
  }
  // the custodian's table by the gateway: the visitors' book, a clay jug and its cup
  const B = R.table;
  add(box(1.15, 0.06, 0.62, B.x, 0.78, B.z), WOOD);
  for (const [lx, lz] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) add(box(0.06, 0.76, 0.06, B.x + lx, 0.38, B.z + lz), "#5a3a22");
  const incline = 25 * Math.PI / 180;
  const book = (g: THREE.BufferGeometry) => g.rotateY(-2.34).translate(B.x - 0.245, 0, B.z);
  const halfLeaf = 0.27, slope = Math.tan(incline);
  const surface = (u: number, v: number) => 0.818 + (0.17 - v) * slope + Math.abs(u) * 0.025 / halfLeaf;
  const cover = new THREE.BoxGeometry(0.56, 0.15, 0.34, 2, 1, 1);
  const p = cover.getAttribute("position");
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? surface(p.getX(i), p.getZ(i)) : 0.81);
  cover.computeVertexNormals();
  add(book(cover), "#824735");
  for (const s of [-1, 1]) {
    const page = new THREE.PlaneGeometry(halfLeaf, 0.322).rotateX(-Math.PI / 2).translate(s * halfLeaf / 2, 0, 0);
    const p = page.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setY(i, surface(p.getX(i), p.getZ(i)) + 0.003);
    page.computeVertexNormals();
    add(book(page), s < 0 ? "#FFF0D0" : "#EAD7B0");
  }
  add(cyl(0.09, 0.12, 0.26, B.x + 0.3, 0.94, B.z - 0.05, 8), "#b5562f");
  add(cyl(0.05, 0.04, 0.09, B.x + 0.1, 0.855, B.z + 0.15, 6), "#c4683a");
  // the painter's easel, the temple on its canvas (it faces south-east: she paints with the castillo before her), and her stool with the paints
  const E = R.easel;
  const easel = boards?.add();
  for (const [lx, lz, tilt] of [[-0.3, 0.12, 0.12], [0.3, 0.12, 0.12], [0, -0.35, -0.22]] as [number, number, number][]) parts.push([boardPart(box(0.045, 1.7, 0.045, 0, 0.85, 0).rotateX(tilt).translate(x + E.x + lx, 0, z + E.z + lz), easel), WOOD]);
  const canvas = (g: THREE.BufferGeometry, c: string) => parts.push([boardPart(g.rotateX(0.12).translate(x + E.x, 0, z + E.z + 0.212), easel), c]);
  canvas(box(0.78, 0.6, 0.03, 0, 1.25, 0), "#f7f3e8");
  canvas(new THREE.PlaneGeometry(0.71, 0.54).translate(0, 1.25, 0.017), "#DBE5CE");
  canvas(new THREE.PlaneGeometry(0.71, 0.178).translate(0, 1.31, 0.019), "#54AFB2");
  canvas(new THREE.PlaneGeometry(0.71, 0.16).translate(0, 1.063, 0.019), "#9DB678");
  const temple = new THREE.Shape([[-0.28, 1.027], [0.28, 1.027], [0.28, 1.103], [0.21, 1.103], [0.21, 1.176], [0.15, 1.176],
    [0.15, 1.254], [0.091, 1.254], [0.091, 1.397], [-0.091, 1.397], [-0.091, 1.254], [-0.15, 1.254],
    [-0.15, 1.176], [-0.21, 1.176], [-0.21, 1.103], [-0.28, 1.103]].map(([u, v]) => new THREE.Vector2(u, v)));
  canvas(new THREE.ShapeGeometry(temple).translate(0, 0, 0.022), "#C88752");
  canvas(new THREE.PlaneGeometry(0.063, 0.077).translate(0, 1.3, 0.024), "#594636");
  canvas(box(0.8, 0.04, 0.08, 0, 0.93, 0.04), WOOD);
  add(cyl(0.2, 0.17, 0.44, R.stool.x, 0.22, R.stool.z, 8), WOOD);
  add(box(0.3, 0.06, 0.2, R.stool.x, 0.47, R.stool.z), "#e9e2d0");
  for (const [k, c] of ["#d8402a", "#f2c230", "#2f7fbf", "#3f8a3a"].entries()) add(box(0.05, 0.03, 0.05, R.stool.x - 0.1 + k * 0.065, 0.51, R.stool.z), c);
  // a stone bench along the west wall, a basket of thread on it; the big stone the iguana lies on
  add(box(0.5, 0.42, 1.7, R.bench.x, 0.21, R.bench.z), GREY[0]);
  add(cyl(0.2, 0.15, 0.2, R.bench.x, 0.52, R.bench.z + 0.5, 8), "#c9a961");
  add(new THREE.CylinderGeometry(0.206, 0.203, 0.045, 8, 1, true).translate(R.bench.x, 0.606, R.bench.z + 0.5), "#795339");
  add(new THREE.RingGeometry(0.166, 0.206, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 2)
    .translate(R.bench.x, 0.629, R.bench.z + 0.5), "#795339");
  for (const [dx, dz, c] of [[-0.094, 0.04, "#D95442"], [0.075, 0.065, "#E5AE39"], [0.016, -0.095, "#278D84"]] as const) {
    add(new THREE.IcosahedronGeometry(0.092, 0).scale(1, 1.12, 1).translate(R.bench.x + dx, 0.68, R.bench.z + 0.5 + dz), c);
  }
  stone(parts, q, x + R.rock.x, 0.2, z + R.rock.z, 1.5, 0.62, "#a8a190");
  iguana(parts, x + R.rock.x + PEPE.x, PEPE.y, z + R.rock.z, PEPE.yaw, PEPE.scale, "#526940", 0.044);
  iguana(parts, x + 5.4, 0.4, z + R.n - 0.3, Math.PI, 0.9, "#8a8f6a");
  iguana(parts, x + R.platform.x - 1.6, R.platform.h, z + R.platform.z - 1.7, 2.2, 0.8, "#76865a");
  // fallen column drums
  parts.push([new THREE.CylinderGeometry(0.36, 0.36, 0.55, 10).rotateZ(Math.PI / 2).rotateY(0.5).translate(x + R.drums[0][0], 0.36, z + R.drums[0][1]), GREY[1]]);
  add(cyl(0.36, 0.38, 0.46, R.drums[1][0], 0.23, R.drums[1][1], 10), GREY[2]);
  // the selva behind the west and south walls
  for (const [jx, jz, sj] of [[R.w - 3.4, R.s - 1.5, 2.3], [R.w - 1.0, R.s + 3.4, 2.4], [-6.0, R.s + 3.6, 2.2], [0.5, R.s + 3.9, 1.9], [6.5, R.s + 3.5, 2.1]]) jungle(parts, q, x + jx, 0, z + jz, sj);
  farPalm(parts, q, x - 3.4, z + R.s + 3.2, 8.5, 1.3, 0.2);
  farPalm(parts, q, x + 9.0, z + R.s + 2.9, 9.5, 0.9, 0.16);
}

/** Invisible limits around the unwalkable terrain, plus the collision footprints of the lawn props.
 *  `ruinsSite` adds the solid stonework with its actual heights. Stairs and landing use the terrain floor. */
export function ruinsWalk(col: Colliders, x: number, z: number) {
  const R = RUINS, S = R.stairs, L = R.landing;
  const edge = (x0: number, x1: number, z0: number, z1: number) => col.addBox(x + (x0 + x1) / 2, z + (z0 + z1) / 2, x1 - x0, z1 - z0, "edge");
  const far = L.back - 3;
  // Keep the rocky ground beyond the kerb closed, leaving the coping and the stairs on the walkable side.
  edge(R.w - 1.5, -S.half - 0.02, S.top, R.n - 0.7);
  edge(S.half + 0.02, R.e + 2.2, S.top, R.n - 0.7);
  for (const sign of [-1, 1]) edge(sign < 0 ? -2.28 : S.half + 0.02, sign < 0 ? -S.half - 0.02 : 2.28, R.n, R.n + 0.3);
  edge(R.w - 1.5, -L.half, far, S.top);
  edge(L.half, R.e + 1.4, far, S.top);
  edge(-L.half - 0.5, L.half + 0.5, far, L.back);
  // The low walls can be crossed along the east frontage. Beyond the west and south coping is scenery.
  edge(R.w - 2.5, R.w - 1.5, R.n - 0.7, R.s + 2.5);
  edge(R.w - 2.5, R.e + 2.2, R.s + 1.5, R.s + 2.5);
  col.addBox(x + R.stela.x, z + R.stela.z, 1.3, 0.9);
  col.addBox(x + R.table.x, z + R.table.z, 1.2, 0.68, "counter");
  col.addCircle(x + R.easel.x, z + R.easel.z, 0.45);
  col.addCircle(x + R.stool.x, z + R.stool.z, 0.24);
  col.addBox(x + R.bench.x, z + R.bench.z, 0.5, 1.7);
  col.addCircle(x + R.rock.x, z + R.rock.z, 0.72);
  for (const [dx, dz] of R.drums) col.addCircle(x + dx, z + dz, 0.4);
  col.addCircle(x + R.palm[0], z + R.palm[1], 0.28);
  FLOORS.push({ x0: x - S.half - 0.05, x1: x + S.half + 0.05, z0: z + S.top, z1: z + S.foot, y: (_px, pz) => ruinsStairY(pz - z) });
  FLOORS.push({ x0: x - L.half, x1: x + L.half, z0: z + L.back, z1: z + S.top, y: () => S.rise });
}

// ------------------------------------------------------------------------------------------------ the tianguis

const POLE = "#7d868c", TIN = "#a3abb2", CLAY = ["#b5562f", "#c4683a", "#a24a2a", "#cf7a45"];
/** A tianguis stall's extents in its own frame (x across, z towards the customers): the solid table and the lona. */
export const STALL_SIZE = { table: { x: 2.1, z0: -0.9, z1: 0.9 }, lona: { x: 2.25, z0: -1.5, z1: 1.7 } };
const CLOTHS = ["#f4f1ea", "#e9f2f7", "#fdf3d7", "#f7e1ea"];
/** A color made darker (for a sign's letters in its lona's color). */
const darker = (hex: string, k = 0.72) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, "0")).join("");

/** A tianguis stall (theme.ts `tianguis`; s91a) made round (x, z), its front (where the customers stand) towards `rot`
 *  (0: +z): a table under an oilcloth, four poles (the front two out over the customers' side) with the bars a lona is
 *  tied to, the lona itself tilted down to the front and sagging a little between the bars, with a white valance;
 *  the goods on the table (and in front of it, or hanging from the frame), and the stall's painted sign standing on
 *  the front bar, where it hides nobody's face. The table and the front poles are solid. */
export function tianguisStall(parts: Part[], goodsParts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, rot: number, goods: TianguisGoods, lona: string, sign: [string, string], seed: number, lonaParts: Part[] = parts) {
  const r = rand(seed);
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  // (the lona and its valance may go in a mesh of their own: `lonaParts`, which the camera looks through, town.ts)
  const addLona = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => lonaParts.push([place(g, x, z, rot), c]);
  const addGoods = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => goodsParts.push([place(g, x, z, rot), c]);
  // the table
  const W = 4.0, D = 1.5, H = 0.85, cloth = CLOTHS[Math.floor(r() * CLOTHS.length)];
  add(box(W, 0.05, D, 0, H - 0.025, 0), "#a87b4f");
  add(box(W + 0.04, 0.012, D + 0.04, 0, H + 0.006, 0), cloth);
  add(box(W + 0.04, 0.42, 0.012, 0, H - 0.2, D / 2 + 0.025), cloth);
  for (const s of [-1, 1]) for (const t of [-1, 1]) add(box(0.06, H - 0.05, 0.06, s * (W / 2 - 0.25), (H - 0.05) / 2, t * (D / 2 - 0.12)), "#6f5236");
  // the frame
  const zb = -1.0, zf = 1.45, yb = 2.8, yf = 2.57, xp = 1.95;
  for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.035, 0.035, yb, 6, 1, true).translate(s * xp, yb / 2, zb), POLE);
    add(new THREE.CylinderGeometry(0.035, 0.035, yf, 6, 1, true).translate(s * xp, yf / 2, zf), POLE);
  }
  add(box(2 * xp + 0.1, 0.05, 0.05, 0, yb, zb), POLE);
  add(box(2 * xp + 0.1, 0.05, 0.05, 0, yf, zf), POLE);
  // the lona, seen from above and from below, and its valance
  const L0 = STALL_SIZE.lona.z0, L1 = STALL_SIZE.lona.z1, LW = 2 * STALL_SIZE.lona.x;
  const yAt = (lz: number) => yb + 0.03 + (yf - yb) * ((lz - zb) / (zf - zb));
  for (const down of [false, true]) {
    const g = new THREE.PlaneGeometry(LW, L1 - L0, 8, 4).rotateX(down ? Math.PI / 2 : -Math.PI / 2);
    const p = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const lx = p.getX(i), lz = p.getZ(i) + (L0 + L1) / 2;
      const along = Math.min(1, Math.max(0, (lz - zb) / (zf - zb)));
      p.setXYZ(i, lx, yAt(lz) - 0.11 * Math.sin(Math.PI * (lx / LW + 0.5)) * Math.sin(Math.PI * along) - (down ? 0.015 : 0), lz);
    }
    g.computeVertexNormals();
    addLona(g, lona);
  }
  for (const s of [1, -1]) addLona(new THREE.PlaneGeometry(LW, 0.2).rotateY(s > 0 ? 0 : Math.PI).translate(0, yAt(L1) - 0.1, L1 + s * 0.004), "#f4f1ea");
  // the painted sign standing on the front bar, on a board (its back seen from behind)
  const ink = darker(lona.toLowerCase() === "#f6c000" ? "#c98a00" : lona);
  add(box(1.78, 0.56, 0.03, 0, yf + 0.33, zf), "#3b2a20");
  const o = new THREE.Vector3(0, 0, zf + 0.02).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  atlas.add("tianguis:" + sign.join("|") + ink, 512, 160, drawBoard(sign[0], sign[1], "#fff6dc", ink, "#3b2a20"), 1.72, 0.52, x + o.x, yf + 0.33, z + o.z, rot);
  // solid: the table, the front poles
  blockRect(col, x, z, rot, -STALL_SIZE.table.x, STALL_SIZE.table.x, STALL_SIZE.table.z0, STALL_SIZE.table.z1, "counter");
  for (const s of [-1, 1]) { const q = new THREE.Vector3(s * xp, 0, zf).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot); col.addCircle(x + q.x, z + q.z, 0.08); }
  STALL_GOODS[goods](addGoods, r, H);
  if (goods === "fruit" || goods === "veg") {
    const colors = goods === "fruit" ? ["#f77f00", "#3f9b2f"] : ["#2d6a1f", "#d62828"];
    for (const [i, cx] of [-1.5, 1.5].entries()) {
      const stacked = goods === "fruit" && i === 0;
      crate(addGoods, cx, 0, 1.0, colors[i]);
      if (stacked) crate(addGoods, cx, 0.26, 1.0, "#f4b400");
      blockRect(col, x, z, rot, cx - 0.26, cx + 0.26, 0.82, 1.18).top = stacked ? 0.625 : 0.365;
    }
  }
}

/** A crate of produce for the stalls (lighter than the mercado's huacal: the stalls show dozens): the box, its
 *  shadowed inside and the top layer of `fruit`. */
function crate(add: Add, x: number, y: number, z: number, fruit: string) {
  add(box(0.5, 0.26, 0.34, x, y + 0.13, z), "#cfa86e");
  add(box(0.52, 0.05, 0.36, x, y + 0.2, z), "#b38b55");
  // The dark insert clears the crate body's closed top by 4 mm.
  add(box(0.44, 0.02, 0.28, x, y + 0.254, z), "#7a5a32");
  for (let i = 0; i < 6; i++) add(new THREE.OctahedronGeometry(0.075, 0).translate(x - 0.15 + (i % 3) * 0.15, y + 0.29, z - 0.07 + Math.floor(i / 3) * 0.14), fruit);
}

type Add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => void;

/** What each kind of stall shows, in its frame (the table top at height h, from x -2 to 2 and z -0.75 to 0.75, the
 *  customers at +z). */
const STALL_GOODS: Record<TianguisGoods, (add: Add, r: () => number, h: number) => void> = {
  // Doña Mari's flowers: buckets of roses, sunflowers (girasoles), cempasúchil, gerberas and white callas on the table,
  // tall gladiolas in buckets on the ground in front
  flowers: (add, r, h) => {
    const bunch = (bx: number, by: number, bz: number, c: string, tall: number) => {
      add(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 8).translate(bx, by + 0.15, bz), TIN);
      add(new THREE.ConeGeometry(0.2, tall, 6).rotateX(Math.PI).translate(bx, by + 0.3 + tall / 2, bz), "#3f7d3a");
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + r(), d = i ? 0.1 : 0;
        add(new THREE.OctahedronGeometry(0.075, 0).translate(bx + Math.cos(a) * d, by + 0.3 + tall + (i ? -0.03 : 0.04), bz + Math.sin(a) * d), c);
      }
    };
    const sunflower = (bx: number, by: number, bz: number) => {
      add(new THREE.CylinderGeometry(0.15, 0.12, 0.3, 8).translate(bx, by + 0.15, bz), TIN);
      for (let i = 0; i < 3; i++) {
        const fx = bx + (i - 1) * 0.11, fy = by + 0.75 + (i % 2) * 0.12, fz = bz + 0.04;
        add(new THREE.CylinderGeometry(0.012, 0.012, fy - by - 0.3, 4, 1, true).translate(fx, (fy + by + 0.3) / 2, fz - 0.03), "#3f7d3a");
        add(new THREE.CylinderGeometry(0.12, 0.12, 0.025, 10).rotateX(Math.PI / 2 - 0.35).translate(fx, fy, fz), "#ffc300");
        add(new THREE.CylinderGeometry(0.05, 0.05, 0.03, 8).rotateX(Math.PI / 2 - 0.35).translate(fx, fy + 0.005, fz + 0.012), "#5a3a1a");
      }
    };
    const cols = ["#d62839", "#f77f00", "#ff8fab", "#f8f4ec", "#e4007c", "#ffd166"];
    [-1.6, -1.05, -0.5, 0.6, 1.15, 1.65].forEach((bx, i) => bunch(bx, h, -0.32 + (i % 2) * 0.12, cols[i], 0.32 + r() * 0.12));
    for (const bx of [-0.95, 1.4]) bunch(bx, h, 0.35, cols[(Math.floor(r() * 6))], 0.25);
    sunflower(0.05, h, -0.2);
    // gladiolas: tall spikes of color in buckets on the ground, in front of the table's ends
    for (const [bx, c] of [[-1.55, "#e4007c"], [-1.15, "#f8f4ec"], [1.2, "#d62839"], [1.6, "#ff8fab"]] as [number, string][]) {
      add(new THREE.CylinderGeometry(0.17, 0.14, 0.38, 8).translate(bx, 0.19, 1.05), TIN);
      for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(0.05, 0.7, 5).translate(bx + (i % 2 ? 0.06 : -0.06), 0.75 + (i % 2) * 0.08, 1.05 + (i < 2 ? 0.05 : -0.05)), c);
      add(new THREE.ConeGeometry(0.14, 0.5, 5).rotateX(Math.PI).translate(bx, 0.6, 1.05), "#3f7d3a");
    }
  },
  // fruit: huacales of mangos, oranges and limes, papayas, pineapples, half a watermelon
  fruit: (add, r, h) => {
    const MANGO = "#f4b400", ORANGE = "#f77f00", LIME = "#3f9b2f";
    crate(add, -1.45, h, -0.15, MANGO); crate(add, -0.85, h, -0.15, ORANGE); crate(add, -1.15, h, 0.3, MANGO);
    crate(add, 0.35, h, 0.25, LIME);
    for (let i = 0; i < 3; i++) add(new THREE.SphereGeometry(0.1, 6, 4).scale(1, 1, 1.8).rotateY(0.3 + i * 0.4).translate(-0.15 + i * 0.22, h + 0.09, -0.3 + (i % 2) * 0.08), i % 2 ? "#f28c28" : "#9bbf3b");
    for (let i = 0; i < 3; i++) {
      const px = 0.85 + i * 0.32, pz = -0.25 + (i % 2) * 0.2;
      add(new THREE.SphereGeometry(0.12, 6, 4).scale(1, 1.35, 1).translate(px, h + 0.16, pz), "#c98b2b");
      add(new THREE.ConeGeometry(0.09, 0.22, 5).translate(px, h + 0.42, pz), "#3f7d3a");
    }
    add(new THREE.SphereGeometry(0.26, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.9, 1.2).translate(1.55, h, 0.3), "#2f7d32");
    add(new THREE.CylinderGeometry(0.26, 0.26, 0.01, 8).scale(1, 1, 1.2).translate(1.55, h + 0.005, 0.3), "#e63946");
  },
  // vegetables: huacales of tomatoes, chiles, onions and avocados, a stack of nopales, limes
  veg: (add, r, h) => {
    crate(add, -1.45, h, -0.15, "#d62828"); crate(add, -0.85, h, -0.15, "#2d6a1f"); crate(add, -0.25, h, -0.15, "#f1ead8");
    crate(add, 0.4, h, -0.15, "#33502a"); crate(add, -1.15, h, 0.3, "#c1121f");
    for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.12, 0.12, 0.025, 7).scale(1, 1, 1.5).rotateY(0.4 * i).translate(0.9 + (i % 2) * 0.05, h + 0.015 + i * 0.026, 0.25), i % 2 ? "#5a9a3a" : "#4b8a33");
    for (let i = 0; i < 9; i++) add(new THREE.OctahedronGeometry(0.05, 0).translate(1.35 + (i % 3) * 0.1, h + 0.05 + Math.floor(i / 3) * 0.03, 0.15 + Math.floor(i / 3) * 0.08), "#4caf50");
  },
  // pan dulce: trays of conchas (white, pink and chocolate sugar tops) and a basket of bolillos
  bread: (add, r, h) => {
    const TOPS = ["#f6efe2", "#f2b8c6", "#6b3d24", "#f3d9a4"];
    for (let k = 0; k < 3; k++) {
      const tx = -1.25 + k * 1.05;
      add(box(0.9, 0.03, 0.62, tx, h + 0.015, -0.05), "#c9ced3");
      for (let i = 0; i < 8; i++) add(new THREE.SphereGeometry(0.085, 6, 3, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.75, 1).translate(tx - 0.3 + (i % 4) * 0.2, h + 0.03, -0.22 + Math.floor(i / 4) * 0.28), TOPS[(i + k) % TOPS.length]);
    }
    add(new THREE.CylinderGeometry(0.3, 0.24, 0.16, 9, 1, true).translate(1.55, h + 0.08, 0.2), "#b8844a");
    for (let i = 0; i < 6; i++) add(new THREE.SphereGeometry(0.08, 6, 4).scale(1.6, 0.8, 1).rotateY(i).translate(1.45 + (i % 3) * 0.1, h + 0.16, 0.12 + Math.floor(i / 3) * 0.14), "#d9a35b");
  },
  // piñatas: three stars hanging from the front bar, a burro and two small stars on the table
  pinatas: (add, r, h) => {
    const PAPER = ["#e4007c", "#f6c000", "#1f6fd1", "#f77f00", "#2a9d5c", "#8e3fd1"];
    const star = (sx: number, sy: number, sz: number, s: number, k: number) => {
      add(new THREE.IcosahedronGeometry(0.26 * s, 0).translate(sx, sy, sz), PAPER[k % PAPER.length]);
      const dirs: [number, number, number][] = [[0, 1, 0], [0, -1, 0], [1, 0.2, 0], [-1, 0.2, 0], [0.5, -0.4, 0.75], [-0.5, -0.4, 0.75], [0, 0.3, -1]];
      dirs.forEach(([dx, dy, dz], i) => {
        const d = new THREE.Vector3(dx, dy, dz).normalize();
        const g = new THREE.ConeGeometry(0.085 * s, 0.38 * s, 5).translate(0, 0.19 * s + 0.2 * s, 0);
        g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d)).translate(sx, sy, sz);
        add(g, PAPER[(k + i + 1) % PAPER.length]);
      });
    };
    [[-1.2, 0], [0, 2], [1.2, 4]].forEach(([sx, k]) => {
      add(box(0.01, 0.42, 0.01, sx, 2.32, 1.45), "#f4f1ea");
      star(sx, 1.82, 1.45, 1, k);
    });
    star(-1.3, h + 0.28, -0.1, 0.7, 1); star(1.35, h + 0.28, 0.0, 0.7, 3);
    // the burro: fringed bands of paper, a long neck, big ears
    const B = (w: number, hh: number, d: number, bx: number, by: number, bz: number, c: string) => add(box(w, hh, d, bx, by, bz), c);
    const y0 = h + 0.4;
    for (let i = 0; i < 4; i++) B(0.14, 0.3, 0.28, -0.24 + i * 0.14, y0, 0.05, PAPER[(i + 1) % PAPER.length]);
    B(0.14, 0.32, 0.16, 0.3, y0 + 0.22, 0.05, PAPER[5]); B(0.26, 0.14, 0.14, 0.38, y0 + 0.36, 0.05, PAPER[0]);
    for (const s of [-1, 1]) B(0.05, 0.16, 0.04, 0.32, y0 + 0.5, 0.05 + s * 0.05, PAPER[1]);
    for (const [lx, lz] of [[-0.24, -0.07], [-0.24, 0.17], [0.16, -0.07], [0.16, 0.17]]) B(0.06, 0.26, 0.06, lx, h + 0.13, lz, PAPER[2]);
  },
  // barro: ollas, cazuelas and jarritos on the table, big ollas on the ground in front
  pottery: (add, r, h) => {
    const olla = (ox: number, oy: number, oz: number, s: number, c: string) => {
      const pts = [[0.0, 0], [0.12, 0.005], [0.2, 0.1], [0.19, 0.22], [0.11, 0.31], [0.1, 0.34], [0.12, 0.37]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
      add(new THREE.LatheGeometry(pts, 7).translate(ox, oy, oz), c);
    };
    const cazuela = (cx: number, cy: number, cz: number, s: number) => {
      const pts = [[0.0, 0], [0.16, 0.01], [0.26, 0.08], [0.3, 0.13]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
      add(new THREE.LatheGeometry(pts, 8).translate(cx, cy, cz), CLAY[2]);
      add(new THREE.CylinderGeometry(0.27 * s, 0.27 * s, 0.01, 8, 1, true).translate(cx, cy + 0.11 * s, cz), "#5a2a18");
    };
    olla(-1.6, h, -0.3, 1.2, CLAY[0]); olla(-1.1, h, -0.25, 1.0, CLAY[1]); olla(-1.35, h, 0.2, 0.8, CLAY[3]);
    cazuela(-0.4, h, -0.2, 1.0); cazuela(-0.4, h + 0.12, -0.2, 0.85); cazuela(0.25, h, 0.15, 1.1);
    for (let i = 0; i < 6; i++) {
      const jx = 0.75 + (i % 3) * 0.2, jz = -0.25 + Math.floor(i / 3) * 0.24;
      add(new THREE.CylinderGeometry(0.06, 0.05, 0.12, 8).translate(jx, h + 0.06, jz), CLAY[i % 4]);
      add(new THREE.TorusGeometry(0.035, 0.012, 4, 6, Math.PI).rotateZ(-Math.PI / 2).translate(jx + 0.06, h + 0.07, jz), CLAY[i % 4]);
    }
    olla(1.55, h, -0.15, 1.3, CLAY[1]); olla(1.6, h, 0.35, 0.9, CLAY[0]);
    for (const [ox, oz, s] of [[-1.55, 1.05, 2.0], [-0.95, 1.1, 1.6], [1.25, 1.05, 1.8], [1.75, 1.1, 1.4]] as [number, number, number][]) olla(ox, 0, oz, s, CLAY[Math.floor(r() * 4)]);
  },
  // sombreros de palma: stacks of straw hats on the table, three hung from the back bar
  hats: (add, r, h) => {
    const STRAW = ["#e6c27a", "#dcb466", "#ecd08f"];
    const hat = (hx: number, hy: number, hz: number, crown: boolean, k: number, tilt = 0) => {
      const brim = new THREE.CylinderGeometry(0.3, 0.31, 0.02, 9).rotateX(tilt).translate(hx, hy, hz);
      add(brim, STRAW[k % 3]);
      if (crown) {
        add(new THREE.CylinderGeometry(0.11, 0.135, 0.13, 7).rotateX(tilt).translate(hx, hy + 0.07, hz), STRAW[(k + 1) % 3]);
        add(new THREE.CylinderGeometry(0.137, 0.137, 0.03, 7, 1, true).rotateX(tilt).translate(hx, hy + 0.025, hz), "#3b2a20");
      }
    };
    [-1.45, -0.7, 0.05, 0.8, 1.5].forEach((sx, i) => {
      const n = 3 + (i % 3);
      for (let k = 0; k < n; k++) hat(sx, h + 0.012 + k * 0.035, (i % 2 ? 0.18 : -0.15), k === n - 1, k + i);
    });
    for (const [hx, k] of [[-1.2, 0], [0, 1], [1.2, 2]] as [number, number][]) hat(hx, 1.95, -0.96, true, k, Math.PI / 2 - 0.15);
  },
  // rebozos y sarapes: folded stacks in stripes, two sarapes hanging from the back bar
  textiles: (add, r, h) => {
    const BANDS = ["#c8102e", "#f77f00", "#f6c000", "#2a9d5c", "#1f6fd1", "#8e3fd1", "#e4007c", "#f4f1ea", "#3b2a20"];
    [-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].forEach((sx, i) => {
      const n = 4 + (i % 3);
      for (let k = 0; k < n; k++) add(box(0.48, 0.045, 0.34, sx, h + 0.023 + k * 0.046, (i % 2 ? 0.12 : -0.12)), BANDS[(i * 3 + k * 2) % BANDS.length]);
    });
    for (const [sx, k] of [[-0.95, 0], [0.95, 4]] as [number, number][]) {
      for (let i = 0; i < 9; i++) add(box(0.12, 1.25, 0.012, sx - 0.48 + i * 0.12, 2.12, -0.98), BANDS[(k + i) % BANDS.length]);
      add(box(1.1, 0.04, 0.03, sx, 2.76, -0.98), "#3b2a20");
    }
  },
  // hamacas de Yucatán: three hanging from the back bar in rainbow stripes, rolled ones on the table
  hammocks: (add, r, h) => {
    const RAINBOW = ["#e4007c", "#f77f00", "#f6c000", "#2a9d5c", "#1f6fd1", "#8e3fd1"];
    for (const [hx, k] of [[-1.25, 0], [0, 2], [1.25, 4]] as [number, number][]) {
      // gathered at the top, wide below: bands from the bar down, each a little wider
      for (let i = 0; i < 7; i++) {
        const w = 0.25 + i * 0.12;
        add(box(w, 0.2, 0.015, hx, 2.6 - i * 0.2, -0.95 + i * 0.012), RAINBOW[(k + i) % RAINBOW.length]);
      }
      add(new THREE.ConeGeometry(0.13, 0.25, 4).translate(hx, 2.68, -0.95), "#f4f1ea");
    }
    for (let i = 0; i < 6; i++) add(new THREE.CylinderGeometry(0.1, 0.1, 0.62, 8).rotateZ(Math.PI / 2).translate(-1.2 + (i % 3) * 0.7, h + 0.1 + Math.floor(i / 3) * 0.19, 0.2 - Math.floor(i / 3) * 0.05), RAINBOW[(i * 2) % RAINBOW.length]);
  },
};

// ------------------------------------------------------------------------------------------------ graphics round 2

/** An agave in the ground or a planter at (x, y, z): pointed blue-green leaves fanning out of its heart. */
function agave(parts: Part[], x: number, y: number, z: number, s = 1, k = 0) {
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + k * 0.7, tilt = 0.45 + (i % 3) * 0.22;
    parts.push([new THREE.ConeGeometry(0.08 * s, 0.85 * s, 4).translate(0, 0.42 * s, 0).rotateZ(tilt).rotateY(a).translate(x, y, z), i % 2 ? "#5f8f6a" : "#6fa37a"]);
  }
  parts.push([new THREE.ConeGeometry(0.07 * s, 0.75 * s, 4).translate(x, y + 0.37 * s, z), "#7bb088"]);
}

/** A long low planter (`len` m along `rot`'s x, 0.9 wide) of limestone, with agaves in it. */
function planter(parts: Part[], col: Colliders, x: number, z: number, rot: number, len: number) {
  parts.push([place(box(len, 0.5, 0.9, 0, 0.25, 0), x, z, rot), STONE]);
  parts.push([place(box(len + 0.08, 0.07, 0.98, 0, 0.53, 0), x, z, rot), WHITE]);
  parts.push([place(box(len - 0.2, 0.04, 0.7, 0, 0.5, 0), x, z, rot), "#6b4a2f"]);
  const n = Math.max(1, Math.round(len / 1.6));
  for (let i = 0; i < n; i++) {
    const u = -len / 2 + (i + 0.5) * (len / n), c = Math.cos(rot), s = Math.sin(rot);
    agave(parts, x + u * c, 0.5, z - u * s, 0.95, i);
  }
  blockRect(col, x, z, rot, -len / 2, len / 2, -0.45, 0.45);
}

/** An intercity coach (an autobús de primera, no brand) made round (0, 0), its front towards +z: tall, white over a
 *  band in `stripe` with a line and a swoosh in `accent`, a long band of tinted windows, the windshield under the
 *  destination's dark band (town.ts paints the destination on it), mirrors on stalks, the luggage bays' doors and
 *  three axles. */
export function coachParts(stripe: string, accent: string): Part[] {
  const parts: Part[] = [], L = 11.6, W = 2.5;
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([g, c]);
  add(box(W, 0.85, L, 0, 0.88, 0), stripe);
  add(box(W, 2.0, L - 0.1, 0, 2.3, -0.05), "#f4f6f8");
  add(box(W - 0.12, 0.14, L - 0.5, 0, 3.36, -0.1), "#e3e6ea");
  for (const s of [-1, 1]) {
    add(box(0.03, 1.0, L - 2.4, s * (W / 2 + 0.01), 2.42, -0.7), "#2f4a5c");
    for (let z = -L / 2 + 0.6; z < L / 2 - 1.9; z += 1.55) add(box(0.04, 1.02, 0.08, s * (W / 2 + 0.02), 2.42, z), "#f4f6f8");
    add(box(0.03, 0.14, L - 0.6, s * (W / 2 + 0.02), 1.5, 0), accent);
    for (const k of [0, 1]) add(box(0.035, 0.2, 2.6, 0, 0, 0).rotateX(0.32).translate(s * (W / 2 + 0.025), 1.82 + k * 0.3, -L / 2 + 2.2 + k * 0.45), accent);
    for (const z of [-2.4, 0.2]) add(box(0.03, 0.55, 2.0, s * (W / 2 + 0.02), 0.85, z), darker(stripe, 0.82));
    add(box(0.06, 0.06, 0.55, s * 1.35, 2.95, L / 2 - 0.15), "#2b2d31");
    add(box(0.1, 0.34, 0.08, s * 1.58, 2.66, L / 2 + 0.12), "#2b2d31");
  }
  const glassX = (W - 0.2) / 2;
  for (const [outline, color] of [
    [[[-glassX, 1.575], [glassX, 1.575], [glassX, 2.35], [-glassX, 2.61]], "#294655"],
    [[[-glassX, 2.61], [glassX, 2.35], [glassX, 2.90], [-glassX, 2.90]], "#587789"],
  ] as const) {
    add(new THREE.ShapeGeometry(new THREE.Shape(outline.map(([u, v]) => new THREE.Vector2(u, v))))
      .translate(0, 0, L / 2 + 0.005), color);
  }
  add(box(W - 0.06, 0.42, 0.06, 0, 3.14, L / 2 - 0.02), "#1d1f22");
  add(box(W, 0.32, 0.16, 0, 0.5, L / 2 + 0.03), "#2b2d31");
  add(box(W, 0.32, 0.16, 0, 0.5, -L / 2 - 0.03), "#2b2d31");
  for (const x of [-0.9, 0.9]) { add(box(0.38, 0.16, 0.05, x, 0.85, L / 2 + 0.02), "#fff4c2"); add(box(0.22, 0.44, 0.05, x, 1.1, -L / 2 - 0.02), "#d8343a"); }
  for (const z of [L / 2 - 2.3, -L / 2 + 2.3, -L / 2 + 3.5]) for (const s of [-1, 1]) {
    add(new THREE.CylinderGeometry(0.52, 0.52, 0.34, 12).rotateZ(Math.PI / 2).translate(s * (W / 2 - 0.1), 0.52, z), "#1d1f22");
    add(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 8).rotateZ(Math.PI / 2).translate(s * (W / 2 - 0.1), 0.52, z), "#9aa3ab");
  }
  return parts;
}

/** A coach's destination in amber capitals on its dark band. */
const drawDestination = (dest: string): Draw => (x, w, h) => {
  x.fillStyle = "#1d1f22"; x.fillRect(0, 0, w, h);
  x.fillStyle = "#ffb627"; x.textAlign = "center"; x.textBaseline = "middle";
  fit(x, dest, h * 0.72, w * 0.9, "'Courier New', monospace", "900"); x.fillText(dest, w / 2, h / 2 + 2);
};

/** The bus terminal outside (theme.ts `busTerminal`; s67a: the andenes, the coaches to Cancún and Tulum) on the station
 *  `b` (layout.ts; it faces north, -z): canopies over its andenes either side of the door (the station's own canopy is
 *  over the door), their painted signs under the front edge, agave planters by the door, and intercity coaches at the
 *  curb of Oak Avenue in front, facing east with the traffic, each with its destination over the windshield. Returns
 *  where benches go under the canopies, facing the street (town.ts puts the town's benches there, with their seats). */
export function busTerminalFront(parts: Part[], col: Colliders, atlas: SignAtlas, b: { x: number; z: number; d: number }, andenes: string[], buses: { x: number; dest: string }[], curbZ: number): [number, number, number][] {
  const front = b.z - b.d / 2, benches: [number, number, number][] = [];
  andenes.forEach((name, i) => {
    const cx = b.x + (i === 0 ? -8.5 : 8.5), half = 2.6, z0 = front - 3.1;
    parts.push([box(half * 2 + 0.4, 0.16, 3.3, cx, 3.55, front - 1.55), "#7a2e2e"]);
    parts.push([box(half * 2 + 0.44, 0.24, 0.08, cx, 3.42, z0 - 0.08), "#f1c27d"]);
    for (const s of [-1, 1]) { parts.push([cyl(0.07, 0.08, 3.5, cx + s * half, 1.75, z0 + 0.15, 8), "#5a5f66"]); col.addCircle(cx + s * half, z0 + 0.15, 0.12); }
    if (i === 0) {
      // Leave room beside the near post from the approach down the platform.
      const x = cx - 0.8, z = z0 + 0.30, rot = Math.PI - 40 * Math.PI / 180;
      atlas.add("anden:" + name, 384, 112, drawPainted(name, "", "#fff3d0", "#7a2e2e", "#4a1c1c"), 1.8, 0.5, x, 3.0, z, rot);
      for (const u of [-0.53, 0.53]) for (const side of [0, Math.PI]) {
        parts.push([place(new THREE.PlaneGeometry(0.068, 0.24).rotateY(side).translate(u, 3.36, -0.008),
          x, z, rot), "#364348"]);
      }
    } else atlas.add("anden:" + name, 384, 112, drawPainted(name, "", "#fff3d0", "#7a2e2e", "#4a1c1c"), 1.7, 0.5, cx, 3.0, z0 - 0.13, Math.PI);
    for (const s of [-1, 1]) benches.push([cx + s * 1.3, front - 1.35, Math.PI]);
  });
  for (const s of [-1, 1]) planter(parts, col, b.x + s * 4.1, front - 0.75, 0, 1.4);
  for (const bus of buses) {
    const z = curbZ - 1.08, rot = Math.PI / 2; // (tight to the curb: clear of the eastbound lane's cars)
    for (const [g, c] of coachParts("#1f6f8b", "#e4007c")) parts.push([place(g, bus.x, z, rot), c]);
    blockRect(col, bus.x, z, rot, -1.3, 1.3, -5.9, 5.9);
    atlas.add("coach:" + bus.dest, 320, 64, drawDestination(bus.dest), 1.9, 0.38, bus.x + 5.823, 3.14, z, rot);
  }
  return benches;
}

/** The airport outside (theme.ts `airportOut`): its drop-off canopy over x0…x1, z0…z1 (the slab's top at y) thatched like
 *  a palapa, a low hip of thatch no higher than `top` (the follow camera's box over it, Game.ts) with a fringe round its
 *  edge; agave planters along the forecourt either side of it; and the painted welcome sign on two posts at the
 *  forecourt's north end, facing the road. */
export function airportFront(parts: Part[], col: Colliders, atlas: SignAtlas, roofs: Part[], c: { x0: number; x1: number; z0: number; z1: number; y: number; top: number }, welcome: [string, string], boards?: MergedBoards) {
  const cx = (c.x0 + c.x1) / 2, cz = (c.z0 + c.z1) / 2, hw = (c.x1 - c.x0) / 2 + 0.5, hd = (c.z1 - c.z0) / 2 + 0.5, k = Math.SQRT2;
  roofs.push([box(c.x1 - c.x0, 0.2, c.z1 - c.z0, cx, c.y - 0.1, cz), "#8a6a4a"]); // the frame under the thatch
  roofs.push([new THREE.CylinderGeometry(1, 1, 0.36, 4, 1, true).rotateY(Math.PI / 4).scale(hw * k, 1, hd * k).translate(cx, c.y - 0.02, cz), THATCH_DARK]);
  const height = c.top - c.y;
  // Coplanar palm-leaf courses replace the old smooth hip; its original underside stays closed.
  const underside = new THREE.ConeGeometry(1, height, 4).rotateY(Math.PI / 4)
    .scale(hw * k, 1, hd * k).translate(cx, c.y + height / 2, cz);
  // A four-sided cone has four side triangles followed by four underside triangles.
  underside.setIndex(Array.from(underside.index!.array).slice(12));
  underside.clearGroups();
  roofs.push([underside, THATCH]);
  for (const [lo, hi, ink] of [[0, 0.34, "#b89258"], [0.34, 0.39, "#80643e"], [0.39, 0.68, "#a88955"],
    [0.68, 0.73, "#80643e"], [0.73, 1, "#b89258"]] as const) {
    roofs.push([new THREE.CylinderGeometry(1 - hi, 1 - lo, height * (hi - lo), 4, 1, true)
      .rotateY(Math.PI / 4).scale(hw * k, 1, hd * k).translate(cx, c.y + height * (lo + hi) / 2, cz), ink]);
  }
  // the fringe's ragged lower edge all round
  const edge = (len: number, at: (u: number) => [number, number]) => {
    for (let u = -len / 2 + 0.15, i = 0; u < len / 2; u += 0.3, i++) {
      const [x, z] = at(u), length = [0.28, 0.36, 0.42][i % 3];
      roofs.push([new THREE.ConeGeometry(0.13, length, 4).rotateX(Math.PI)
        .translate(x, c.y - 0.11 - length / 2, z), Math.round(u / 0.3) % 2 ? THATCH : THATCH_DARK]);
    }
  };
  for (const s of [-1, 1]) { edge(hw * 2, (u) => [cx + u, cz + s * hd]); edge(hd * 2, (u) => [cx + s * hw, cz + u]); }
  planter(parts, col, c.x0 + 2.3, c.z0 - 8, Math.PI / 2, 6);
  planter(parts, col, c.x0 + 2.3, c.z1 + 7, Math.PI / 2, 8);
  // (the sign turned a little towards the avenue coming up to the terminal)
  const sx = c.x0 + 1.2, sz = c.z0 - 3.6, rot = -1.15;
  const ax = Math.cos(rot), az = -Math.sin(rot); // (along the sign)
  const welcomeBoard = boards?.add();
  for (const s of [-1, 1]) {
    const x = sx + s * 2.45 * ax, z = sz + s * 2.45 * az;
    parts.push([boardPart(cyl(0.09, 0.1, 3.9, x, 1.95, z, 8), welcomeBoard), WOOD]);
    col.addCircle(x, z, 0.14);
  }
  atlas.add("welcome:" + welcome[0], 640, 192, drawBoard(welcome[0], welcome[1], "#fff6dc", "#1f6f8b", "#e4007c"), 5.0, 1.5, sx + 0.1 * Math.sin(rot), 3.0, sz + 0.1 * Math.cos(rot), rot, true, welcomeBoard);
}

/** An iron banca for the zócalo (theme.ts `zocalo`), made round (x, z) as town.ts's street bench is (the seat facing
 *  `rot`: 0 is +z): honey wooden slats on dark green wrought-iron ends with curled armrests. */
export function banca(parts: Part[], x: number, z: number, rot: number) {
  const add = (g: THREE.BufferGeometry, c: string) => parts.push([place(g, x, z, rot), c]);
  const iron = "#245a43", wood = "#b07a46";
  for (let i = 0; i < 3; i++) add(box(1.86, 0.05, 0.14, 0, 0.48, -0.15 + i * 0.16), wood);
  for (let i = 0; i < 2; i++) add(box(1.86, 0.12, 0.04, 0, 0.66 + i * 0.18, -0.26), wood);
  for (const s of [-1, 1]) {
    add(box(0.06, 0.06, 0.5, s * 0.86, 0.43, 0), iron);
    for (const dz of [-0.2, 0.2]) add(box(0.05, 0.44, 0.05, s * 0.86, 0.22, dz), iron);
    add(box(0.05, 0.6, 0.05, s * 0.86, 0.75, -0.27), iron);
    add(new THREE.TorusGeometry(0.12, 0.022, 4, 10, Math.PI * 1.3).rotateY(Math.PI / 2).translate(s * 0.9, 0.62, 0.08), iron);
  }
}

/** A laurel's whitewashed trunk (theme.ts `zocalo`): the lower metre and a bit painted white, round a trunk of radius r. */
export function whitewash(parts: Part[], x: number, z: number, r: number) {
  parts.push([cyl(r * 0.92, r * 1.04, 1.25, x, 0.62, z, 10), "#f4f1ea"]);
}

/** The blocks of each letter the town's big letters use, on a grid 4 wide (2 for I) and 6 high: [x0, y0, x1, y1]; a
 *  diagonal as [x0, y0, x1, y1, tilt] (a block turned about its middle). Í is I with its accent. */
const LETTER: Record<string, { w: number; b: number[][] }> = {
  P: { w: 4, b: [[0, 0, 1, 6], [1, 5, 3.4, 6], [3, 2.8, 4, 5.4], [1, 2.6, 3.4, 3.6]] },
  U: { w: 4, b: [[0, 0.6, 1, 6], [3, 0.6, 4, 6], [0.4, 0, 3.6, 1]] },
  E: { w: 4, b: [[0, 0, 1, 6], [1, 5, 4, 6], [1, 2.5, 3.2, 3.5], [1, 0, 4, 1]] },
  R: { w: 4, b: [[0, 0, 1, 6], [1, 5, 3.4, 6], [3, 3.2, 4, 5.4], [1, 2.6, 3.4, 3.6], [1.9, 0, 3.1, 3, -0.38]] },
  T: { w: 4, b: [[0, 5, 4, 6], [1.5, 0, 2.5, 5]] },
  O: { w: 4, b: [[0, 0.6, 1, 5.4], [3, 0.6, 4, 5.4], [0.4, 0, 3.6, 1], [0.4, 5, 3.6, 6]] },
  C: { w: 4, b: [[0, 0.6, 1, 5.4], [0.4, 0, 4, 1], [0.4, 5, 4, 6]] },
  L: { w: 4, b: [[0, 0, 1, 6], [1, 0, 4, 1]] },
  I: { w: 1.6, b: [[0.3, 0, 1.3, 6]] },
  B: { w: 4, b: [[0, 0, 1, 6], [1, 5, 3.2, 6], [1, 2.5, 3.2, 3.5], [1, 0, 3.4, 1], [3, 3.4, 4, 5.4], [3, 0.6, 4, 2.6]] },
  "Í": { w: 1.6, b: [[0.3, 0, 1.3, 6], [0.5, 6.5, 1.5, 7.1, -0.5]] },
};

/** Letras monumentales (theme.ts `letras`): the town's name in big block letters `h` m high standing on a low white
 *  plinth, each letter in its own bright color with a white band across it, their fronts towards +z, from x0 along x
 *  at z. With their collider. */
export function letras(parts: Part[], col: Colliders, text: string, x0: number, z: number, h: number, colors: string[]) {
  const u = h / 6, depth = 0.38, gap = 0.9 * u, space = 2.6 * u;
  let x = x0, k = 0;
  for (const ch of text) {
    if (ch === " ") { x += space; continue; }
    const L = LETTER[ch];
    if (!L) continue;
    const c = colors[k++ % colors.length];
    for (const [a, b, cx, cy, tilt = 0] of L.b) {
      const w = (cx - a) * u, hh = (cy - b) * u, g = box(w, hh, depth, 0, 0, 0);
      if (tilt) g.rotateZ(tilt);
      parts.push([g.translate(x + ((a + cx) / 2) * u, 0.28 + ((b + cy) / 2) * u, z), c]);
    }
    // a white band across the letter's front, a third of the way up (its strokes only: drawn over each block there)
    for (const [a, b, cx, cy, tilt = 0] of L.b) {
      const y0 = 2.0, y1 = 2.35;
      if (tilt || cy <= y0 || b >= y1) continue;
      parts.push([box((cx - a) * u + 0.01, (y1 - y0) * u, 0.02, x + ((a + cx) / 2) * u, 0.28 + ((y0 + y1) / 2) * u, z + depth / 2 + 0.005), "#ffffff"]);
    }
    x += L.w * u + gap;
  }
  const len = x - gap - x0;
  parts.push([box(len + 0.6, 0.28, depth + 0.5, x0 + len / 2, 0.14, z), WHITE]);
  parts.push([box(len + 0.7, 0.05, depth + 0.6, x0 + len / 2, 0.3, z), STONE]);
  col.addBox(x0 + len / 2, z, len + 0.6, depth + 0.5, "sign");
}

/** A house number on a talavera tile: a cobalt number on white inside a blue border with little corner flowers. */
const drawTile = (n: string): Draw => (x, w, h) => {
  x.fillStyle = "#f7f3ea"; roundRect(x, 2, 2, w - 4, h - 4, 10); x.fill();
  x.lineWidth = 7; x.strokeStyle = "#1f4e9c"; roundRect(x, 8, 8, w - 16, h - 16, 8); x.stroke();
  x.fillStyle = "#f2b705";
  for (const [cx, cy] of [[18, 18], [w - 18, 18], [18, h - 18], [w - 18, h - 18]]) { x.beginPath(); x.arc(cx, cy, 5, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = "#1f4e9c"; x.textAlign = "center"; x.textBaseline = "middle";
  fit(x, n, h * 0.6, w * 0.7, "Georgia, serif", "900"); x.fillText(n, w / 2, h / 2 + 3);
};

/** A house front's Mexican details (theme.ts `houseFronts`): a painted band (a rodapié) along the bottom of the front
 *  wall, an iron grille (a protección) over the front door, its number on a talavera tile beside it, and potted plants
 *  either side of the door. `P(u, v)` as for houseFront, from the door (u along the front, v out of it), `rot` the
 *  front's heading, `w` the front's width, the door `doorW` wide. */
export function houseDetails(parts: Part[], atlas: SignAtlas, P: (u: number, v: number) => [number, number], rot: number, w: number, doorW: number, wall: string, num: string, civic = false) {
  const at = (g: THREE.BufferGeometry, u: number, v: number, c: string) => { const [x, z] = P(u, v); parts.push([place(g, x, z, rot), c]); };
  const band = darker(wall, 0.78);
  at(box(w + 0.02, 0.62, 0.04, 0, 0.31, 0), 0, 0.02, band);
  at(box(w + 0.03, 0.05, 0.06, 0, 0.64, 0), 0, 0.02, "#f4f1ea");
  // the grille: upright bars, three cross bars and a scroll, standing out from the door's frame
  const gw = doorW + 0.1, v = 0.27;
  const barHeight = civic ? .38 : 2.45, barY = civic ? 2.26 : 1.25;
  if (civic) at(new THREE.PlaneGeometry(gw, barHeight).translate(0, barY, 0), 0, v - .04, "#88ada4");
  for (let i = 0; i <= 8; i++) at(box(0.035, barHeight, 0.035, -gw / 2 + (i * gw) / 8, barY, 0), 0, v, IRON);
  for (const y of civic ? [2.07, 2.45] : [0.05, 1.05, 2.45]) at(box(gw + 0.04, 0.045, 0.045, 0, y, 0), 0, v, IRON);
  if (!civic) {
    at(new THREE.TorusGeometry(0.16, 0.02, 4, 12), 0, v, IRON);
    parts[parts.length - 1][0].translate(0, 1.75, 0);
  }
  const [tx, tz] = P(-(doorW / 2 + 0.62), 0.05);
  // (bigger, and lower: at 1.95 m the portal's slab hid half of it from the walking camera)
  atlas.add("tile:" + num, 160, 120, drawTile(num), 0.46, 0.34, tx, 1.62, tz, rot);
  for (const s of [-1, 1]) {
    at(cyl(0.2, 0.15, 0.36, 0, 0.18, 0), s * (doorW / 2 + 0.55), 0.55, "#c56f4c");
    at(new THREE.IcosahedronGeometry(0.28, 0).scale(1, 1.2, 1).translate(0, 0.62, 0), s * (doorW / 2 + 0.55), 0.55, s > 0 ? "#3f7d3a" : "#4a8a3c");
    at(new THREE.OctahedronGeometry(0.08).translate(0.12, 0.82, 0.1), s * (doorW / 2 + 0.55), 0.55, s > 0 ? "#e63946" : "#f6c000");
  }
}

// ------------------------------------------------------------------------------------- graphics round 3

/** The overhead lines of a Mexican street (theme.ts `cables`): concrete poles with a cross arm and a transformer on
 *  every third (in `parts`), three lines sagging from pole to pole, and service drops from a pole to a house's front
 *  (pole index, then the point on the wall) (in `lines`: a mesh of their own in town.ts, without shadows, thin, so the
 *  walking camera neither comes in for them nor stops at them: occlusion.ts leaves them out). */
export function cables(parts: Part[], lines: Part[], col: Colliders, poles: [number, number][], drops: [number, number, number, number][]) {
  const CONCRETE = "#b9b4aa", LINE = "#26292e";
  const line = (a: THREE.Vector3, b: THREE.Vector3, sag: number, r = 0.024) => {
    const n = 6;
    let p = a.clone();
    for (let i = 1; i <= n; i++) {
      const t = i / n, q = new THREE.Vector3().lerpVectors(a, b, t);
      q.y -= Math.sin(t * Math.PI) * sag;
      const d = q.clone().sub(p), len = d.length();
      const g = new THREE.BoxGeometry(r, r, len + 0.01).lookAt(d);
      lines.push([g.translate((p.x + q.x) / 2, (p.y + q.y) / 2, (p.z + q.z) / 2), LINE]);
      p = q;
    }
  };
  const tops: THREE.Vector3[][] = [];
  poles.forEach(([x, z], i) => {
    parts.push([cyl(0.1, 0.15, 8.6, x, 4.3, z, 6), CONCRETE]);
    parts.push([box(0.12, 0.12, 1.5, x, 7.9, z), "#8a8f94"]);
    for (const dz of [-0.6, 0, 0.6]) parts.push([cyl(0.035, 0.035, 0.12, x, 8.02, z + dz, 5), "#e8e2d6"]);
    if (i % 3 === 1) {
      parts.push([cyl(0.22, 0.22, 0.6, x + 0.32, 6.6, z, 8), "#8a8f94"]);
      parts.push([box(0.05, 0.05, 0.3, x + 0.32, 6.95, z), "#5a5f64"]);
    }
    col.addCircle(x, z, 0.18);
    tops.push([-0.6, 0, 0.6].map((dz) => new THREE.Vector3(x, 8.06, z + dz)));
  });
  for (let i = 0; i + 1 < tops.length; i++) for (let k = 0; k < 3; k++) {
    const a = tops[i][k], b = tops[i + 1][k];
    line(a, b, 0.3 + 0.012 * a.distanceTo(b));
  }
  for (const [pi, x, y, z] of drops) {
    const a = tops[pi][1].clone().setY(7.6), b = new THREE.Vector3(x, y, z);
    line(a, b, 0.25 + 0.02 * a.distanceTo(b), 0.02);
    lines.push([box(0.12, 0.18, 0.08, x, y - 0.12, z), "#d9d4c7"]);
  }
}

/** Clay pots with plants by the shops' doors (a pair at each spot: x, z of the door, how far either side, facing). */
/** (graphics round 5, theme.ts `adoquin`) What stands on a centro's sidewalks: green trash bins on posts (x, z, which
 *  way the bin's opening looks), rows of iron bolardos at the curb (from x0, z0 to x1, z1, one every 1.4 m) and a
 *  shoeshine stand (a bolero's raised chair on its box, the brushes' box at its foot; x, z, the chair facing `rot`). */
export function sidewalkProps(parts: Part[], col: Colliders, o: { bins: [number, number, number][]; bolardos: [number, number, number, number][]; bolero: [number, number, number] | null }) {
  const GREEN = "#2f6b4f", IRON = "#2b2b2b";
  for (const [x, z, rot] of o.bins) {
    const add = (g: THREE.BufferGeometry, c: string) => parts.push([place(g, x, z, rot), c]);
    add(cyl(0.05, 0.05, 1.05, 0, 0.52, -0.2, 6), IRON);
    add(cyl(0.25, 0.21, 0.55, 0, 0.82, 0.05, 8), GREEN);
    add(cyl(0.26, 0.26, 0.05, 0, 1.1, 0.05, 8), "#24533d");
    add(box(0.3, 0.12, 0.02, 0, 0.88, 0.3), "#f4f1ea");
    col.addCircle(x, z, 0.3);
  }
  for (const [x0, z0, x1, z1] of o.bolardos) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.4));
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
      parts.push([cyl(0.1, 0.13, 0.7, x, 0.35, z, 6), IRON]);
      parts.push([new THREE.SphereGeometry(0.11, 6, 3).translate(x, 0.72, z), IRON]);
      parts.push([cyl(0.135, 0.135, 0.06, x, 0.5, z, 6), "#c9a227"]);
      col.addCircle(x, z, 0.15).vault = 0.83;
    }
  }
  if (o.bolero) {
    const [x, z, rot] = o.bolero, add = (g: THREE.BufferGeometry, c: string) => parts.push([place(g, x, z, rot), c]);
    const WOODB = "#7a4a2c", RED = "#b5332e";
    add(box(0.9, 0.42, 1.0, 0, 0.21, -0.05), WOODB); // the platform
    add(box(0.62, 0.08, 0.5, 0, 0.84, -0.1), RED); // the seat
    add(box(0.62, 0.62, 0.08, 0, 1.17, -0.36), RED); // its back
    for (const sx of [-1, 1]) {
      add(box(0.06, 0.42, 0.46, sx * 0.31, 0.63, -0.1), WOODB);
      add(box(0.08, 0.06, 0.46, sx * 0.34, 1.02, -0.1), WOODB); // the arms
      add(box(0.1, 0.32, 0.12, sx * 0.13, 0.58, 0.32), "#9a9a9a"); // the foot rests
    }
    add(box(0.42, 0.24, 0.26, 0.15, 0.12, 0.8), "#5a3a22"); // the brushes' box
    add(box(0.06, 0.12, 0.26, 0.15, 0.3, 0.8), "#5a3a22");
    add(cyl(0.025, 0.025, 1.5, -0.4, 1.17, -0.45, 5), IRON); // the umbrella
    add(new THREE.ConeGeometry(0.85, 0.32, 8, 1, true).translate(-0.4, 1.95, -0.3), "#1f6fd1");
    blockRect(col, x, z, rot, -0.5, 0.5, -0.6, 0.95);
  }
}

export function macetas(parts: Part[], col: Colliders, spots: [number, number, number][]) {
  const r = rand(7171);
  for (const [x, z, half] of spots) for (const s of [-1, 1]) {
    const px = x + s * half, k = 0.85 + r() * 0.3;
    parts.push([cyl(0.28 * k, 0.2 * k, 0.5 * k, px, 0.25 * k, z, 7), "#b5562f"]);
    parts.push([cyl(0.3 * k, 0.3 * k, 0.06 * k, px, 0.5 * k, z, 7), "#a24a2a"]);
    const firstLeaf = parts.length;
    if (r() < 0.5) for (let i = 0; i < 7; i++) {
      // an agave: pointed leaves fanning out
      const a = (i / 7) * Math.PI * 2 + r(), tilt = 0.35 + (i % 3) * 0.22;
      parts.push([new THREE.ConeGeometry(0.07 * k, 0.75 * k, 4).translate(0, 0.37 * k, 0).rotateZ(-tilt).rotateY(a).translate(px, 0.5 * k, z), i % 2 ? "#5b8c5a" : "#6f9e66"]);
    } else {
      parts.push([new THREE.IcosahedronGeometry(0.42 * k, 0).scale(1, 1.1, 1).translate(px, 0.92 * k, z), "#3f7d3a"]);
      for (let i = 0; i < 5; i++) parts.push([new THREE.OctahedronGeometry(0.07 * k, 0).translate(px + Math.cos(i * 1.3) * 0.3 * k, 1.0 * k + (i % 2) * 0.18 * k, z + Math.sin(i * 1.3) * 0.3 * k), ["#e4007c", "#ff8fab", "#f6c000"][i % 3]]);
    }
    let top = 0;
    for (let i = firstLeaf; i < parts.length; i++) {
      const [g] = parts[i];
      g.computeBoundingBox();
      top = Math.max(top, g.boundingBox!.max.y);
    }
    col.addCircle(px, z, 0.3 * k).vault = top;
  }
}

/** A fruit cart (frutas picadas, cocos): a cart with a glass case of cut fruit in cups, coconuts on top, a striped
 *  umbrella, three bicycle wheels; its painted sign both sides (the atlas). Facing `rot` (its front to +z). */
export function fruitCart(parts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, rot: number, sign: string) {
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  add(box(1.3, 0.55, 0.75, 0, 0.75, 0), "#f4f1ea");
  add(box(1.32, 0.12, 0.77, 0, 0.53, 0), "#1f8a4c");
  add(box(1.2, 0.36, 0.62, 0, 1.21, 0), "#cfe8ef");
  add(box(1.24, 0.04, 0.66, 0, 1.41, 0), "#f4f1ea");
  const FR = ["#ff8a00", "#e63946", "#f6c000", "#8ac926", "#ff8fab"];
  for (let i = 0; i < 10; i++) {
    const cx = -0.45 + (i % 5) * 0.225, cz = i < 5 ? -0.13 : 0.13;
    add(cyl(0.06, 0.05, 0.16, cx, 1.12, cz, 6), "#f4f1ea");
    add(cyl(0.055, 0.055, 0.04, cx, 1.22, cz, 6), FR[i % FR.length]);
  }
  for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.13, 6, 4).scale(1, 0.9, 1).translate(-0.4 + i * 0.2, 1.53, (i % 2) * 0.12 - 0.06), "#5a8f2e");
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.27, 0.04, 4, 10).translate(s * 0.45, 0.28, -0.42), "#26292e");
  add(new THREE.TorusGeometry(0.27, 0.04, 4, 10).translate(0, 0.28, 0.75), "#26292e");
  add(box(0.05, 0.05, 0.6, 0, 0.45, 0.5), "#26292e");
  add(cyl(0.02, 0.02, 1.8, 0.5, 1.95, 0, 5), "#7d868c");
  const colours = ["#e4007c", "#ffffff", "#f6c000", "#ffffff", "#00a6a6", "#ffffff", "#f77f00", "#ffffff"];
  for (let i = 0; i < 8; i++) add(new THREE.ConeGeometry(1.0, 0.4, 1, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4).translate(0.5, 2.95, 0), colours[i]);
  for (const s of [-1, 1]) {
    const o = new THREE.Vector3(0, 0.8, s * 0.385).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    atlas.add("fruit:" + sign, 384, 128, drawBoard(sign, "", "#fff3d0", "#1f8a4c", "#14532d"), 1.28, 0.42, x + o.x, o.y, z + o.z, rot + (s > 0 ? 0 : Math.PI));
  }
  blockRect(col, x, z, rot, -0.75, 0.75, -0.75, 1.1, "counter");
}

/** The water man's cargo tricycle (the garrafones delivered to the houses): a front box of blue water jugs, a seat, the
 *  rear wheel; facing `rot` (the box ahead, to +z). */
export function waterTrike(parts: Part[], col: Colliders, x: number, z: number, rot: number) {
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.3, 0.04, 4, 10).rotateY(Math.PI / 2).translate(s * 0.48, 0.3, 0.55), "#26292e");
  add(new THREE.TorusGeometry(0.3, 0.04, 4, 10).rotateY(Math.PI / 2).translate(0, 0.3, -0.75), "#26292e");
  add(box(1.05, 0.08, 0.95, 0, 0.55, 0.55), "#1f6fd1");
  for (const [w, d, ox, oz] of [[1.05, 0.04, 0, 0.08], [1.05, 0.04, 0, 1.02], [0.04, 0.95, -0.5, 0.55], [0.04, 0.95, 0.5, 0.55]] as [number, number, number, number][]) add(box(w, 0.3, d, ox, 0.74, oz), "#1f6fd1");
  for (let i = 0; i < 4; i++) {
    const jx = -0.24 + (i % 2) * 0.48, jz = 0.32 + Math.floor(i / 2) * 0.46;
    add(cyl(0.17, 0.17, 0.42, jx, 0.8, jz, 7), "#9fd3ec");
    add(cyl(0.06, 0.07, 0.07, jx, 1.05, jz, 6), "#2a7fc0");
  }
  add(box(0.06, 0.06, 1.2, 0, 0.55, -0.2), "#26292e");
  add(box(0.06, 0.5, 0.06, 0, 0.8, -0.5), "#26292e");
  add(box(0.28, 0.08, 0.32, 0, 1.08, -0.52), "#1d1d1d");
  add(box(0.6, 0.05, 0.05, 0, 1.15, 0.1), "#26292e");
  // The narrow rear wheel and frame are reachable in a running jump. The saddle and cargo are taller.
  blockRect(col, x, z, rot, -0.12, 0.12, -1.1, -0.36).vault = 0.64;
  blockRect(col, x, z, rot, -0.15, 0.15, -0.68, -0.36).vault = 1.12;
  blockRect(col, x, z, rot, -0.12, 0.12, -0.36, 0.075).vault = 0.58;
  blockRect(col, x, z, rot, -0.6, 0.6, 0.075, 1.1).vault = 1.175;
}

/** El Muelle's terrace on the sand beside its pier (theme.ts `terrace`): a wooden deck on posts with a rail, tables in
 *  bright colours with their chairs, a palapa umbrella over each pair. Each deck x0, x1, z0, z1; one collider for it. */
export function terrace(parts: Part[], col: Colliders, decks: [number, number, number, number][]) {
  const CLOTH = ["#e4007c", "#00a6a6", "#f6a800", "#7ac143", "#1f6fd1", "#ff5a36"];
  let k = 0;
  for (const [x0, x1, z0, z1] of decks) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
    const boards = Math.max(1, Math.round(w / 0.5));
    const bands: [number, THREE.ColorRepresentation][] = Array.from({ length: boards }, (_, i): [number, THREE.ColorRepresentation] =>
      [1, ["#b78a60", "#c0986c", "#ad8158"][i % 3]]);
    for (const [g, color] of boxTopBands(w, 0.28, d, "#b8895a", bands)) parts.push([g.translate(cx, 0.26, cz), color]);
    for (let i = 0; i <= boards; i++) parts.push([box(0.02, 0.005, d, x0 + i * (w / boards), 0.402, cz), "#9a6f45"]);
    for (const [px, pz] of [[x0 + 0.2, z0 + 0.2], [x1 - 0.2, z0 + 0.2], [x0 + 0.2, z1 - 0.2], [x1 - 0.2, z1 - 0.2]]) parts.push([cyl(0.1, 0.1, 0.8, px, 0.0, pz, 6), "#7a5a3a"]);
    // the rail along its sea side and its ends
    parts.push([box(w, 0.06, 0.06, cx, 1.25, z0 + 0.05), "#f4f1ea"]);
    for (let i = 0; i <= 6; i++) parts.push([box(0.05, 0.85, 0.05, x0 + 0.05 + i * ((w - 0.1) / 6), 0.82, z0 + 0.05), "#f4f1ea"]);
    for (const ex of [x0 + 0.05, x1 - 0.05]) parts.push([box(0.06, 0.06, d, ex, 1.25, cz), "#f4f1ea"]);
    const n = Math.max(1, Math.floor(w / 2.6));
    for (let i = 0; i < n; i++) {
      const tx = x0 + (i + 0.5) * (w / n), tz = cz - 0.1, cloth = CLOTH[k++ % CLOTH.length];
      parts.push([cyl(0.42, 0.42, 0.05, tx, 1.12, tz, 8), cloth]);
      parts.push([cyl(0.045, 0.045, 0.7, tx, 0.75, tz, 6), "#3a3d42"]);
      for (const s of [-1, 1]) {
        const chx = tx + s * 0.72, chair = CLOTH[(k + (s > 0 ? 2 : 4)) % CLOTH.length];
        parts.push([box(0.42, 0.05, 0.42, chx, 0.86, tz), chair]);
        parts.push([box(0.05, 0.45, 0.42, chx + s * 0.19, 1.09, tz), chair]);
        for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) parts.push([box(0.03, 0.42, 0.03, chx + lx, 0.62, tz + lz), "#3a3d42"]);
      }
      // a palapa umbrella over the table
      parts.push([cyl(0.05, 0.05, 2.5, tx, 1.65, tz, 6), WOOD]);
      parts.push([new THREE.ConeGeometry(1.35, 0.7, 8).translate(tx, 3.15, tz), THATCH]);
      parts.push([new THREE.CylinderGeometry(1.35, 1.42, 0.2, 8, 1, true).translate(tx, 2.72, tz), THATCH_DARK]);
    }
    col.addBox(cx, cz, w, d);
  }
}

/** A coconut seller's cart on the malecón (cocos fríos): a cart with an ice box, green coconuts piled on it, a
 *  machete's block, straws, a parasol; its sign both sides. Facing `rot`. */
export function cocoCart(parts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, rot: number, sign: string) {
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  add(box(1.4, 0.7, 0.8, 0, 0.7, 0), "#1f6fd1");
  add(box(1.44, 0.06, 0.84, 0, 1.08, 0), "#f4f1ea");
  // Stock stays at the far end; the seller's right hand and chopping block have a clear silhouette.
  for (let i = 0; i < 9; i++) add(coconutShell().translate(-0.57 + (i % 2) * 0.26, 1.24 + Math.floor(i / 4) * 0.2, -0.18 + Math.floor((i % 4) / 2) * 0.26), i % 3 ? COCONUT_GREEN : "#4f8a3a");
  add(box(0.3, 0.12, 0.3, 0.52, 1.17, -0.10), "#8a5a3c");
  // Spare straws stand on the opposite front corner, outside the working block's outline.
  for (let i = 0; i < 6; i++) add(cyl(0.008, 0.008, 0.2, 0.02 + (i % 3) * 0.03, 1.3, 0.24 + Math.floor(i / 3) * 0.03, 4), ["#e4007c", "#f6c000", "#00a6a6"][i % 3]);
  for (const s of [-1, 1]) add(new THREE.TorusGeometry(0.28, 0.045, 4, 10).translate(s * 0.5, 0.29, -0.4), "#26292e");
  add(cyl(0.02, 0.02, 1.7, -0.6, 1.95, 0.3, 5), "#7d868c");
  const colours = ["#00a6a6", "#ffffff", "#7ac143", "#ffffff", "#00a6a6", "#ffffff", "#7ac143", "#ffffff"];
  for (let i = 0; i < 8; i++) add(new THREE.ConeGeometry(0.95, 0.38, 1, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4).translate(-0.6, 2.85, 0.3), colours[i]);
  for (const s of [-1, 1]) {
    const o = new THREE.Vector3(0, 0.7, s * 0.41).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
    atlas.add("coco:" + sign, 384, 160, drawBoard(sign, "", "#eafbe0", "#1f6fd1", "#0b3b7a"), 1.34, 0.56, x + o.x, o.y, z + o.z, rot + (s > 0 ? 0 : Math.PI));
  }
  blockRect(col, x, z, rot, -0.8, 0.8, -0.7, 0.7, "counter");
}

/** Towels on the sand (x, z, which way they lie, colour) and a beach bag beside some: flat, in the no-shadow mesh. */
export function towels(parts: Part[], spots: [number, number, number, string][]) {
  spots.forEach(([x, z, rot, c], i) => {
    parts.push([place(box(0.95, 0.025, 1.85, 0, 0.012, 0), x, z, rot), c]);
    for (let k = 0; k < 3; k++) parts.push([place(box(0.95, 0.027, 0.09, 0, 0.013, -0.6 + k * 0.6), x, z, rot), "#ffffff"]);
    if (i % 2 === 0) parts.push([place(box(0.42, 0.3, 0.2, 0.75, 0.15, -0.4), x, z, rot), ["#f6a800", "#e4007c", "#1f6fd1"][i % 3]]);
  });
}

/** The atrial cross before the church (a stone cross on a stepped base, as colonial churches have in their atriums). */
export function atrialCross(parts: Part[], col: Colliders, x: number, z: number) {
  for (let k = 0; k < 3; k++) parts.push([box(1.5 - k * 0.4, 0.25, 1.5 - k * 0.4, x, 0.125 + k * 0.25, z), k % 2 ? "#cfc6b0" : "#ddd5c0"]);
  parts.push([box(0.24, 2.2, 0.24, x, 0.75 + 1.1, z), "#e8e1cf"]);
  parts.push([box(1.0, 0.22, 0.22, x, 2.35, z), "#e8e1cf"]);
  col.addCircle(x, z, 0.8);
}

/** A mirador at the meadow's edge (theme.ts `mirador`): a wooden platform up two steps, its rail, a bench, and the sign
 *  pointing out to the cenote across the meadow (the atlas). Facing `rot` (the view to +z). */
export function mirador(parts: Part[], col: Colliders, atlas: SignAtlas, x: number, z: number, rot: number, sign: string, boards?: MergedBoards) {
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, x, z, rot), c]);
  add(box(4.0, 0.5, 3.0, 0, 0.25, 0), "#a07a52");
  for (const k of [0, 1]) add(box(1.4, 0.18, 0.4, 0, 0.09 + k * 0.18, -1.7 + k * 0.2), "#8a6a4a");
  for (let i = 0; i <= 8; i++) add(box(0.06, 0.82, 0.06, -1.95 + i * (3.9 / 8), 0.91, 1.45), "#61462F");
  add(box(4.0, 0.15, 0.13, 0, 1.365, 1.435), "#B98552");
  for (const s of [-1, 1]) {
    add(box(0.15, 0.15, 3.0, s * 1.925, 1.365, 0), "#B98552");
    for (let i = 0; i < 4; i++) {
      const width = i === 0 ? 0.15 : 0.06;
      add(box(width, 0.82, width, s * (2 - width / 2), 0.91, -1.4 + i * 0.95), "#61462F");
    }
  }
  add(box(1.6, 0.08, 0.4, 0, 0.95, -0.6), "#8a6a4a");
  for (const s of [-1, 1]) add(box(0.08, 0.42, 0.36, s * 0.7, 0.71, -0.6), "#7a5a3a");
  const signBoard = boards?.add();
  parts.push([boardPart(place(cyl(0.05, 0.05, 2.3, 1.6, 1.15, -1.2, 6), x, z, rot), signBoard), "#7a5a3a"]);
  // (on the post's side it is read from: behind it, the post hid the middle of the words)
  const o = new THREE.Vector3(1.6, 2.15, -1.27).applyAxisAngle(new THREE.Vector3(0, 1, 0), rot);
  atlas.add("mirador:" + sign, 512, 160, drawBoard(sign, "", "#fff3d0", "#2f6b34", "#1d4a22"), 1.6, 0.5, x + o.x, o.y, z + o.z, rot + Math.PI, false, signBoard);
  blockRect(col, x, z, rot, -2.0, 2.0, -1.5, 1.5);
}

// ------------------------------------------------------------------------------------------------ graphics round 4

/** The town's street trees as the tropics grow them (theme.ts `tropicalTrees`), each made round (0, 0) on the ground
 *  as town.ts's round tree is (the same instancing, a colour each). The trunk: taller and forking into two limbs under
 *  the crown, so the crown reads as an umbrella held up, not a ball on a stick. */
export function tropicalTrunk(): THREE.BufferGeometry {
  // (open-ended: the ends are hidden in the ground and the crown; the triangles go to the crowns)
  const parts = [
    new THREE.CylinderGeometry(0.15, 0.27, 2.5, 5, 1, true).translate(0, 1.25, 0),
    new THREE.CylinderGeometry(0.07, 0.13, 1.5, 4, 1, true).rotateZ(0.75).translate(-0.5, 2.85, 0.05),
    new THREE.CylinderGeometry(0.07, 0.12, 1.4, 4, 1, true).rotateZ(-0.7).rotateY(0.5).translate(0.42, 2.85, -0.22),
  ];
  return mergeGeometries(parts.map((g) => g.toNonIndexed()), false)!;
}

/** An almendro's trunk: straight up through its layers (they hang off it), with a level limb out under each of the two
 *  lower layers, so between the layers it reads as the tree it is. */
export function almendroTrunk(): THREE.BufferGeometry {
  const parts = [
    new THREE.CylinderGeometry(0.09, 0.26, 4.6, 5, 1, true).translate(0, 2.3, 0),
    new THREE.CylinderGeometry(0.05, 0.1, 1.9, 4, 1, true).rotateZ(1.45).translate(0.85, 2.95, -0.1),
    new THREE.CylinderGeometry(0.05, 0.09, 1.6, 4, 1, true).rotateZ(-1.45).rotateY(0.9).translate(-0.45, 3.75, 0.5),
  ];
  return mergeGeometries(parts.map((g) => g.toNonIndexed()), false)!;
}

/** A ceiba's trunk (theme.ts `ceibas`): tall and grey, standing on buttress roots, two limbs reaching out under the
 *  crown. Open-ended, as the other trunks. */
export function ceibaTrunk(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [new THREE.CylinderGeometry(0.42, 0.62, 10, 8, 1, true).translate(0, 5, 0)];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    parts.push(new THREE.ConeGeometry(0.5, 2.2, 4).scale(0.35, 1, 1).rotateY(-a).translate(Math.cos(a) * 0.6, 1.0, Math.sin(a) * 0.6));
  }
  for (const s of [-1, 1]) parts.push(new THREE.CylinderGeometry(0.12, 0.22, 3.2, 6, 1, true).rotateZ(s * 0.8).translate(s * 1.1, 10.6, 0));
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
}

/** A ceiba's crown: the flamboyán's wide flat one, twice as wide, high over the roofs. */
export function ceibaCrown(): THREE.BufferGeometry {
  return flamboyanCrown().scale(2.1, 1.5, 2.1).translate(0, 6.2, 0);
}

/** A flamboyán's (or a parota's) crown: wide, flat-topped and a little lumpy, lower at its rim, lifted high. Few
 *  triangles (a town has a hundred and more, all drawn wherever one is in view): a faceted dome, flat lumps on it and
 *  round its rim. */
export function flamboyanCrown(): THREE.BufferGeometry {
  const lump = (sx: number, sy: number, sz: number, x: number, y: number, z: number, rot = 0) => new THREE.OctahedronGeometry(1, 0).rotateY(rot).scale(sx, sy, sz).translate(x, y, z);
  const parts: THREE.BufferGeometry[] = [
    new THREE.SphereGeometry(1, 7, 3).scale(2.75, 0.62, 2.55).translate(0, 3.7, 0),
    lump(1.55, 0.5, 1.4, 0.55, 4.05, -0.35, 0.4),
    lump(1.3, 0.45, 1.2, -0.95, 3.98, 0.65, 1.1),
  ];
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57 + 0.3, r = 2.35 + (i % 2) * 0.25;
    parts.push(lump(0.95, 0.42, 0.85, Math.cos(a) * r, 3.45 - (i % 3) * 0.08, Math.sin(a) * r, a));
  }
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
}

/** An almendro's (Indian almond's) crown, as the tree grows: its branches come out in whorls, level, so the crown is
 *  three broad flat layers of leaves with sky between them, the top one hardly narrower than the bottom (wider than
 *  tall, never a cone: graphics round 5, the round-4 tiers narrowing upward read as fir trees). Each layer is a flat
 *  dome of leaves and three or four flat lumps off its edge, turned against the one below, so its outline is ragged and
 *  lop-sided; the layers step out to one side and back as they rise. */
export function almendroCrown(): THREE.BufferGeometry {
  const lump = (sx: number, sy: number, sz: number, x: number, y: number, z: number, rot = 0) => new THREE.OctahedronGeometry(1, 0).rotateY(rot).scale(sx, sy, sz).translate(x, y, z);
  const parts: THREE.BufferGeometry[] = [];
  // [radius x, radius z, height, offset x, offset z, turn, lumps]
  ([[2.75, 2.35, 3.05, 0.15, -0.1, 0.2, 4], [2.35, 2.05, 3.85, -0.35, 0.25, 1.3, 4], [1.75, 1.55, 4.55, 0.25, 0.05, 2.2, 3]] as const).forEach(([rx, rz, y, ox, oz, rot, n], t) => {
    parts.push(new THREE.SphereGeometry(1, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2).scale(rx, 0.34, rz).rotateY(rot).translate(ox, y, oz));
    parts.push(new THREE.CircleGeometry(1, 8).rotateX(Math.PI / 2).scale(rx, 1, rz).rotateY(rot).translate(ox, y, oz)); // (its underside)
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2 + t * 0.4, r = 0.82 + (i % 2) * 0.12;
      parts.push(lump(0.95 - t * 0.12, 0.2, 0.75 - t * 0.08, ox + Math.cos(a) * rx * r, y + 0.05 - (i % 2) * 0.06, oz + Math.sin(a) * rz * r, a));
    }
  });
  return mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false)!;
}

/** A house's front as a Mexican house has it (theme.ts `casas`), where Maple Harbor has a porch roof on two thin posts:
 *  the ground floor's concrete portal (a slab on two square columns, its edge in the trim's colour) with the upstairs
 *  terrace on it behind an iron railing, potted plants up there; two plastic chairs under it; on the flat roof the
 *  rebar left standing at its corners for the next floor (varillas) and a clothesline with the wash. `P(u, v)` as for
 *  houseFront, `rot` the front's heading; `w`, `d`, `h` the house's width, depth and height. In `parts` what casts a
 *  shadow, in `flat` the thin things. */
export function casa(parts: Part[], flat: Part[], P: (u: number, v: number) => [number, number], rot: number, w: number, d: number, h: number, wall: string, trim: string, seed: number) {
  const at = (list: Part[], g: THREE.BufferGeometry, u: number, v: number, c: THREE.ColorRepresentation) => { const [x, z] = P(u, v); list.push([place(g, x, z, rot), c]); };
  const r = rand(seed);
  // the slab's width, depth out from the wall, underside (no wider or deeper than Maple Harbor's porch roof: P25's
  // camera at Cedar Lane looks past house5's corner to Maggie)
  const SW = 6.4, SD = 2.6, Y = 3.0;
  at(parts, box(SW, 0.3, SD, 0, Y + 0.15, 0), 0, SD / 2, wall);
  at(parts, box(SW + 0.08, 0.32, 0.1, 0, Y + 0.15, 0), 0, SD + 0.01, trim);
  for (const s of [-1, 1]) at(parts, box(0.1, 0.32, SD, 0, Y + 0.15, 0), s * (SW / 2 + 0.01), SD / 2, trim);
  // the columns where the porch's posts were (their colliders: town.ts), and a pilaster against the wall behind each
  for (const s of [-1, 1]) {
    at(parts, box(0.36, Y, 0.36, 0, Y / 2, 0), s * 2.8, 2.5, wall);
    at(parts, box(0.44, 0.12, 0.44, 0, Y - 0.06, 0), s * 2.8, 2.5, trim);
  }
  // the terrace's railing: a top rail and a bottom rail, posts, and the bars between (flat strips facing the street,
  // and along the sides); a parapet-height wall at the ends against the house
  const ry = Y + 0.3, rh = 0.95;
  for (const y of [ry + 0.08, ry + rh]) {
    at(flat, box(SW - 0.1, 0.05, 0.05, 0, y, 0), 0, SD - 0.08, IRON);
    for (const s of [-1, 1]) at(flat, box(0.05, 0.05, SD - 0.1, 0, y, 0), s * (SW / 2 - 0.05), SD / 2, IRON);
  }
  for (let u = -SW / 2 + 0.05; u <= SW / 2; u += SW / 4) at(flat, box(0.07, rh, 0.07, 0, ry + rh / 2, 0), u, SD - 0.08, IRON);
  for (let u = -SW / 2 + 0.2; u < SW / 2 - 0.1; u += 0.19) at(flat, new THREE.PlaneGeometry(0.03, rh - 0.1).translate(0, ry + rh / 2 + 0.02, 0.0), u, SD - 0.06, IRON);
  for (const s of [-1, 1]) for (let v = 0.25; v < SD - 0.1; v += 0.19) at(flat, new THREE.PlaneGeometry(0.03, rh - 0.1).rotateY(Math.PI / 2).translate(0, ry + rh / 2 + 0.02, 0), s * (SW / 2 - 0.05), v, IRON);
  // pots up on the terrace (a palm, a geranium)
  for (const [u, big] of [[-2.6, 1], [2.2, 0.8]] as const) {
    at(parts, cyl(0.24 * big, 0.18 * big, 0.36 * big, 0, ry + 0.18 * big, 0), u, SD - 0.55, "#c56f4c");
    at(parts, new THREE.IcosahedronGeometry(0.4 * big, 0).scale(1, 1.2, 1).translate(0, ry + 0.36 * big + 0.36 * big, 0), u, SD - 0.55, big > 0.9 ? "#3f7d3a" : "#4a8a3c");
    if (big < 0.9) at(flat, new THREE.OctahedronGeometry(0.09).translate(0.1, ry + 0.95, 0.15), u, SD - 0.55, "#e63946");
  }
  // two plastic chairs under the portal, either side of the door, facing the street (on the porch's floor, 0.35 up)
  for (const [u, c] of [[-1.95, "#f2f1ec"], [1.95, "#c8312f"]] as const) {
    const y0 = 0.35, turn = u < 0 ? 0.25 : -0.3;
    const chair: Part[] = [
      [box(0.46, 0.05, 0.44, 0, y0 + 0.44, 0), c], [box(0.46, 0.46, 0.05, 0, y0 + 0.7, -0.21).rotateX(-0.12), c],
      ...[[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].map(([lx, lz]) => [box(0.05, 0.44, 0.05, lx, y0 + 0.22, lz), c] as Part),
    ];
    for (const [g, cc] of chair) at(parts, g.rotateY(turn), u, 1.15, cc);
  }
  // on the roof: rebar at its four corners (bundles of four rods, rusty), and the wash on a line across its front half
  const RUST = "#6b4630";
  for (const su of [-1, 1]) for (const sv of [0.3, d - 0.3]) for (const [a, b] of [[-0.06, -0.06], [0.06, -0.06], [-0.06, 0.06], [0.06, 0.06]]) {
    const tilt = (r() - 0.5) * 0.12;
    for (const turn of [0, Math.PI / 2]) at(flat, new THREE.PlaneGeometry(0.035, 0.85).rotateY(turn).rotateZ(tilt).translate(0, h + 1.3, 0), su * (w / 2 - 0.3) + a, -sv + b, RUST);
  }
  const lv = -2.2, lu0 = -w / 2 + 1.6, lu1 = w / 2 - 3.2, ly = h + 1.75;
  for (const u of [lu0, lu1]) at(flat, box(0.05, 1.55, 0.05, 0, h + 0.97, 0), u, lv, "#8a8f94");
  at(flat, box(lu1 - lu0, 0.015, 0.015, 0, ly, 0), (lu0 + lu1) / 2, lv, "#e8e2d6");
  const WASH = ["#f4f1ea", "#e4007c", "#1f6fd1", "#f6c000", "#ffffff", "#2a9d5c", "#ff8fab", "#f77f00"];
  for (let u = lu0 + 0.35; u < lu1 - 0.3; u += 0.55 + r() * 0.25) {
    const ww = 0.35 + r() * 0.25, hh = 0.35 + r() * 0.35;
    at(flat, new THREE.PlaneGeometry(ww, hh).translate(0, ly - hh / 2 - 0.02, 0), u, lv, WASH[Math.floor(r() * WASH.length)]);
    at(flat, new THREE.PlaneGeometry(ww, hh).rotateY(Math.PI).translate(0, ly - hh / 2 - 0.02, 0), u, lv - 0.01, "#d9d4c7");
  }
}

/** The church's atrium and a bolder facade (theme.ts `atrio`; the church as `church` builds it, at x, z facing `face`):
 *  a whitewashed atrium wall with merlons round a paved atrium before the door, its gate between two pillars with
 *  finials; on the facade white columns either side of the door on pedestals, an entablature over them, and a niche with
 *  a saint in white stone either side. `depth`: how far the atrium reaches out from the facade, `left` and `right` how far
 *  it reaches either side of the door (seen from the facade: the left side is -x in its own frame). */
export function atrio(parts: Part[], flat: Part[], col: Colliders, x: number, z: number, face: Face, depth: number, left: number, right: number, gate: number) {
  const rot = faceRot(face), add = (list: Part[], g: THREE.BufferGeometry, c: string) => list.push([place(g, x, z, rot), c]);
  const LIME = "#f6f1e4", CAP = "#e3d6b8", TRIM = "#f7f2e6";
  // the paving: limestone slabs in two tones, a band down the middle to the door
  add(flat, box(left + right, 0.04, depth, (right - left) / 2, 0.02, depth / 2), "#e2d6bd");
  add(flat, box(2.4, 0.045, depth, 0, 0.025, depth / 2), "#cdbd9c");
  const H = 0.95, T = 0.34;
  const wall = (x0: number, x1: number, z0: number, z1: number) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    add(parts, box(w, H, d, cx, H / 2, cz), LIME);
    add(parts, box(w + 0.06, 0.08, d + 0.06, cx, H + 0.04, cz), CAP);
    // merlons along its top
    const along = w > d, len = along ? w : d;
    for (let s = -len / 2 + 0.45; s <= len / 2 - 0.3; s += 1.05) {
      add(parts, new THREE.ConeGeometry(0.2, 0.42, 4).rotateY(Math.PI / 4).translate(along ? cx + s : cx, H + 0.29, along ? cz : cz + s), LIME);
    }
    blockRect(col, x, z, rot, x0, x1, z0, z1);
  };
  wall(-left, -gate, depth - T, depth); wall(gate, right, depth - T, depth);
  wall(-left, -left + T, 0.3, depth - T); wall(right - T, right, 0.3, depth - T);
  // the gate's pillars with their finials
  for (const s of [-1, 1]) {
    add(parts, box(0.6, 1.9, 0.6, s * (gate + 0.15), 0.95, depth - T / 2), LIME);
    add(parts, box(0.72, 0.12, 0.72, s * (gate + 0.15), 1.94, depth - T / 2), CAP);
    add(parts, new THREE.SphereGeometry(0.2, 8, 6).translate(s * (gate + 0.15), 2.2, depth - T / 2), LIME);
    add(parts, new THREE.ConeGeometry(0.08, 0.3, 6).translate(s * (gate + 0.15), 2.5, depth - T / 2), CAP);
  }
  // the facade: columns either side of the door on pedestals, their capitals, the entablature over them
  for (const s of [-1, 1]) {
    add(parts, box(0.56, 0.6, 0.46, s * 1.75, 0.75, 0.2), TRIM);
    add(parts, new THREE.CylinderGeometry(0.17, 0.2, 3.3, 10).translate(s * 1.75, 2.7, 0.2), TRIM);
    add(parts, box(0.56, 0.18, 0.46, s * 1.75, 4.42, 0.2), TRIM);
  }
  add(parts, box(4.4, 0.26, 0.42, 0, 4.64, 0.17), TRIM);
  add(parts, box(1.1, 0.24, 0.3, 0, 4.9, 0.12), TRIM);
  // a niche either side with a saint in white stone
  for (const s of [-1, 1]) {
    const nx = s * 3.05;
    add(flat, box(0.78, 1.35, 0.04, nx, 3.35, 0.02), "#6e5434");
    add(flat, new THREE.CylinderGeometry(0.39, 0.39, 0.04, 12, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2).translate(nx, 4.02, 0.02), "#6e5434");
    add(parts, new THREE.TorusGeometry(0.47, 0.08, 4, 10, Math.PI).translate(nx, 4.02, 0.06), TRIM);
    for (const t of [-1, 1]) add(parts, box(0.12, 1.4, 0.14, nx + t * 0.47, 3.33, 0.06), TRIM);
    add(parts, box(0.95, 0.12, 0.3, nx, 2.62, 0.12), TRIM);
    add(parts, new THREE.CylinderGeometry(0.13, 0.2, 0.95, 8).translate(nx, 3.17, 0.1), "#fbf8f0");
    add(parts, new THREE.SphereGeometry(0.12, 8, 6).translate(nx, 3.76, 0.1), "#fbf8f0");
  }
}

/** The airport's terminal as a small Riviera Maya airport's (theme.ts `airportOut.terminal`; its walls' colours are
 *  theme.ts `buildings`): a thatched palapa roof over the front hall, and a Maya step-fret frieze (a greca) in
 *  terracotta along the top of the front wall. The building is `b` (facing -x: its front wall at x - w / 2), the hall
 *  under the thatch `hall` metres deep. */
export function airportTerminal(parts: Part[], flat: Part[], col: Colliders, b: { x: number; z: number; w: number; d: number; h: number }, hall: number, arcades: [number, number][]) {
  const fx = b.x - b.w / 2;
  palapaRoof(parts, fx + hall / 2, b.z, hall, b.d, b.h);
  // a portal of arches against the front wall either side of the drop-off (z0…z1 each), cream with a terracotta cap
  const BAY = 3.65, AH = 5.6, AW = 2.65, SPRING = 3.25, DEPTH = 0.5;
  for (const [z0, z1] of arcades) {
    const n = Math.max(1, Math.round((z1 - z0) / BAY)), bay = (z1 - z0) / n;
    for (let i = 0; i < n; i++) {
      const sh = new THREE.Shape();
      sh.moveTo(0, 0); sh.lineTo(bay, 0); sh.lineTo(bay, AH); sh.lineTo(0, AH); sh.lineTo(0, 0);
      const hole = new THREE.Path(), c = bay / 2, r = AW / 2;
      hole.moveTo(c - r, 0); hole.lineTo(c - r, SPRING); hole.absarc(c, SPRING, r, Math.PI, 0, true); hole.lineTo(c + r, 0); hole.lineTo(c - r, 0);
      sh.holes.push(hole);
      const g = withoutGroundFaces(new THREE.ExtrudeGeometry(sh, { depth: DEPTH, bevelEnabled: false, curveSegments: 5 }));
      // (the shape's x along the front, toward +z; extruded out from the wall, toward -x)
      parts.push([g.rotateY(-Math.PI / 2).translate(fx - 0.02, 0, z0 + i * bay), "#fbf1dc"]);
    }
    parts.push([box(DEPTH + 0.16, 0.22, z1 - z0 + 0.1, fx - DEPTH / 2 - 0.02, AH + 0.11, (z0 + z1) / 2), "#b5523b"]);
    col.addBox(fx - DEPTH / 2, (z0 + z1) / 2, DEPTH + 0.1, z1 - z0);
  }
  // the greca: a band top and bottom, and between them steps going up and down in turn (flat strips on the wall)
  const y0 = 10.15, y1 = 11.75, step = 0.32, len = b.d - 1.2, RED = "#b5523b";
  const strip = (z: number, y: number, w: number, h: number) => flat.push([new THREE.PlaneGeometry(w, h).rotateY(-Math.PI / 2).translate(fx - 0.06, y, z), RED]);
  strip(b.z, y0, len, 0.14); strip(b.z, y1, len, 0.14);
  const motif = 6 * step;
  for (let s = -len / 2 + 0.1; s + motif <= len / 2; s += motif) {
    for (let k = 0; k < 3; k++) {
      // three steps up from the bottom band, then three down from the top band
      strip(b.z + s + (k + 0.5) * step, y0 + 0.07 + ((k + 1) * 0.36) / 2, step * 0.9, (k + 1) * 0.36);
      strip(b.z + s + (3 + k + 0.5) * step, y1 - 0.07 - ((3 - k) * 0.36) / 2, step * 0.9, (3 - k) * 0.36);
    }
  }
}

/** The bus terminal's front as a central de autobuses' (theme.ts `busTerminal.front`; `b` the building, facing -z):
 *  white pilasters up its front between the windows, a terracotta band along its foot; and travellers' suitcases by
 *  the benches (x, z each: a rolling case standing up, its handle out). */
export function terminalFront(parts: Part[], flat: Part[], col: Colliders, b: { x: number; z: number; w: number; d: number; h: number }, pilasters: number[], cases: [number, number][]) {
  const front = b.z - b.d / 2;
  for (const u of pilasters) {
    parts.push([box(0.5, b.h - 0.9, 0.16, b.x + u, 0.5 + (b.h - 0.9) / 2, front - 0.08), "#fbf6ea"]);
    parts.push([box(0.66, 0.2, 0.24, b.x + u, b.h - 0.35, front - 0.1), "#fbf6ea"]);
  }
  flat.push([box(b.w + 0.04, 0.75, 0.04, b.x, 0.5 + 0.375, front - 0.02), "#c4683a"]);
  const COLORS = ["#1f6fd1", "#e4007c", "#2b2d42", "#f6a800"];
  cases.forEach(([x, z], i) => {
    const c = COLORS[i % COLORS.length];
    parts.push([box(0.42, 0.6, 0.26, x, 0.36, z), c]);
    parts.push([box(0.44, 0.04, 0.28, x, 0.5, z), darker(c)]);
    for (const s of [-1, 1]) parts.push([box(0.03, 0.42, 0.03, x + s * 0.12, 0.87, z + 0.1), "#55595e"]);
    parts.push([box(0.27, 0.04, 0.04, x, 1.08, z + 0.1), "#2b2b2e"]);
    for (const s of [-1, 1]) parts.push([cyl(0.04, 0.04, 0.05, x + s * 0.16, 0.05, z - 0.08, 6).rotateZ(Math.PI / 2).translate(0, 0, 0), "#1d1f22"]);
    col.addCircle(x, z, 0.3);
  });
}

/** The meadow round the cenote as the Yucatán's scrub (theme.ts `meadow`): low shrubs in clumps and tufts of tall
 *  grass scattered over x0…x1, z0…z1 (none within the `clear` circles: x, z, radius), and ceibas standing over the selva
 *  behind it (x, z each: a tall grey trunk with buttress roots, a wide flat crown high up). */
export function meadow(parts: Part[], x0: number, x1: number, z0: number, z1: number, clear: [number, number, number][], ceibas: [number, number][]) {
  const r = rand(5150), GREENS = ["#4f8a3a", "#5c9a3f", "#3f7d3a", "#6aa346", "#7a9a48"], DRY = ["#9cb04e", "#8fa848", "#b3bd62"];
  const free = (x: number, z: number) => clear.every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) > cr);
  for (let i = 0; i < 48; i++) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0), s = 0.5 + r() * 0.65;
    if (!free(x, z)) continue;
    const g = GREENS[Math.floor(r() * GREENS.length)];
    parts.push([new THREE.IcosahedronGeometry(s, 0).scale(1.3, 0.75, 1.1).translate(x, s * 0.55, z), g]);
    if (r() < 0.5) parts.push([new THREE.IcosahedronGeometry(s * 0.7, 0).scale(1.2, 0.8, 1).translate(x + s * 0.9, s * 0.4, z + (r() - 0.5) * s), GREENS[Math.floor(r() * GREENS.length)]]);
  }
  for (let i = 0; i < 30; i++) {
    const x = x0 + r() * (x1 - x0), z = z0 + r() * (z1 - z0);
    if (!free(x, z)) continue;
    const c = DRY[Math.floor(r() * DRY.length)];
    for (let k = 0; k < 2; k++) parts.push([new THREE.ConeGeometry(0.16, 0.6 + r() * 0.35, 4).rotateZ((k - 1) * 0.35).translate(x + (k - 1) * 0.12, 0.35, z), c]);
  }
  for (const [x, z] of ceibas) {
    parts.push([new THREE.CylinderGeometry(0.42, 0.62, 10, 8, 1, true).translate(x, 5, z), "#9a958a"]);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      parts.push([new THREE.ConeGeometry(0.5, 2.2, 4).scale(0.35, 1, 1).rotateY(-a).translate(x + Math.cos(a) * 0.6, 1.0, z + Math.sin(a) * 0.6), "#8c877b"]);
    }
    for (const s of [-1, 1]) parts.push([new THREE.CylinderGeometry(0.12, 0.22, 3.2, 6, 1, true).rotateZ(s * 0.8).translate(x + s * 1.1, 10.6, z), "#9a958a"]);
    parts.push([flamboyanCrown().scale(2.1, 1.5, 2.1).translate(x, 6.2, z), "#3f7d3a"]);
  }
}

// ------------------------------------------------------------------------------------------------ the surf palapa

/** A chalkboard: dark slate in a wooden frame, a title and a few lines in chalk, read from the walkway. */
const drawChalk = (title: string, lines: string[]): Draw => (x, w, h) => {
  x.fillStyle = "#8a6a4a"; roundRect(x, 0, 0, w, h, 10); x.fill();
  const b = Math.min(w, h) * 0.05;
  x.fillStyle = "#26302c"; x.fillRect(b, b, w - 2 * b, h - 2 * b);
  // (chalk dust: a few lighter smears)
  x.fillStyle = "rgba(255,255,255,0.045)";
  for (let i = 0; i < 6; i++) x.fillRect(b + ((i * 137) % 60) / 100 * w, b + ((i * 71) % 80) / 100 * h, w * 0.3, h * 0.035);
  x.textAlign = "center"; x.textBaseline = "middle";
  const rows = lines.length + (title ? 1.25 : 0), rowH = (h - 2 * b - h * 0.06) / rows;
  let y = b + h * 0.03;
  if (title) {
    const { size: s } = fit(x, title, rowH * 0.86, w - 2 * b - 16, FONT, "900");
    x.font = `900 ${s}px ${FONT}`; x.fillStyle = "#ffd166"; x.fillText(title, w / 2, y + rowH * 0.62);
    x.fillStyle = "#ffd166"; x.fillRect(w * 0.2, y + rowH * 1.16, w * 0.6, Math.max(2, h * 0.008));
    y += rowH * 1.25;
  }
  const size = Math.min(...lines.map((l) => fit(x, l, rowH * 0.74, w - 2 * b - 18, FONT, "800").size));
  lines.forEach((l, i) => {
    x.font = `800 ${size}px ${FONT}`; x.fillStyle = i % 2 ? "#f4f1ea" : "#fdfcf7";
    x.fillText(l, w / 2, y + rowH * (i + 0.52));
  });
};

/** What the surf school's palapa needs to know (theme.ts `surfShack`): where it stands and which way its counter
 *  faces (heading: 0 to +z), its name and the line under it, the report on the chalkboard, the prices on the board
 *  behind the counter, and where the kayak lies on the sand (x, z, heading). */
export interface SurfShack {
  x: number; z: number; rot: number;
  name: string; sub: string;
  report: [title: string, ...lines: string[]];
  prices: [title: string, ...lines: string[]];
  kayak: [number, number, number];
}

/** The watersports palapa on the beach (theme.ts `surfShack`): a thatched roof on four posts over a plank floor, a
 *  painted counter with its name, the day's surf report on a chalkboard beside it and the prices on a board behind
 *  it, surfboards standing in a rack along its seaward side, two paddleboards with their paddles against the back,
 *  masks, snorkels and fins on the counter and on pegs, and a kayak on the sand. Its front is local +z. */
export function surfShack(parts: Part[], roofs: Part[], col: Colliders, atlas: SignAtlas, s: SurfShack, boards?: MergedBoards) {
  const { x, z, rot } = s;
  const add = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation, to: Part[] = parts) => to.push([place(g, x, z, rot), c]);
  /** A point of the palapa's own plan in the town. */
  const at = (lx: number, lz: number): [number, number] => [x + lx * Math.cos(rot) + lz * Math.sin(rot), z - lx * Math.sin(rot) + lz * Math.cos(rot)];
  const HW = 1.35, HD = 2.1, POST = 2.55;
  // the plank floor, the posts, the beams round their tops
  add(box(HW * 2 + 0.2, 0.1, HD * 2 + 0.2, 0, 0.05, 0), "#b8895a");
  for (let k = -4; k <= 4; k++) add(box(HW * 2 + 0.2, 0.012, 0.03, 0, 0.106, k * 0.47), "#94683c");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(cyl(0.085, 0.1, POST, sx * HW, POST / 2, sz * HD, 7), WOOD);
  for (const sx of [-1, 1]) add(box(0.12, 0.12, HD * 2 + 0.5, sx * HW, POST - 0.06, 0), "#7a5a3c");
  for (const sz of [-1, 1]) add(box(HW * 2 + 0.5, 0.12, 0.12, 0, POST - 0.06, sz * HD), "#7a5a3c");
  // the thatch: a hip roof well out over the posts, a darker skirt and crown, a ragged fringe of leaf ends
  const k = 1 / Math.SQRT1_2, rw = HW + 0.85, rd = HD + 0.85, RH = 1.55;
  add(new THREE.ConeGeometry(1, RH, 4).rotateY(Math.PI / 4).scale(rw / k, 1, rd / k).translate(0, POST + RH / 2 - 0.05, 0), THATCH, roofs);
  add(new THREE.ConeGeometry(1, 0.75, 4, 1, true).rotateY(Math.PI / 4).scale((rw * 0.62) / k, 1, (rd * 0.62) / k).translate(0, POST + RH * 0.62, 0), THATCH_DARK, roofs);
  add(new THREE.ConeGeometry(1, 0.42, 4).rotateY(Math.PI / 4).scale((rw * 0.24) / k, 1, (rd * 0.24) / k).translate(0, POST + RH - 0.02, 0), THATCH_DARK, roofs);
  add(new THREE.CylinderGeometry(1, 1.02, 0.26, 4, 1, true).rotateY(Math.PI / 4).scale(rw / k, 1, rd / k).translate(0, POST - 0.16, 0), THATCH_DARK, roofs);
  for (let i = 0; i < 30; i++) {
    const side = i % 4, t = (Math.floor(i / 4) + 0.5 + (side % 2) * 0.3) / 7.5 - 0.5;
    const [fx, fz] = side === 0 ? [t * 2 * rw, rd] : side === 1 ? [rw, t * 2 * rd] : side === 2 ? [t * 2 * rw, -rd] : [-rw, t * 2 * rd];
    // (none over the counter and the two who talk across it: the leaf ends hung in front of their faces there)
    if (side === 0 || fz > 0.4) continue;
    add(new THREE.ConeGeometry(0.14, 0.26 + (i % 3) * 0.07, 4).rotateX(Math.PI).translate(fx, POST - 0.3 - (i % 3) * 0.03, fz), i % 2 ? THATCH : THATCH_DARK, roofs);
  }
  // the counter across the front, painted, a wooden top; its name on its front, and on a board on the roof's edge
  // over the heads of whoever stands at it, towards the front and towards the walkway (local +x)
  const CZ = HD - 0.25;
  add(box(HW * 2 - 0.24, 0.98, 0.5, 0, 0.59, CZ), "#17a2a2");
  add(box(HW * 2 - 0.24, 0.1, 0.52, 0, 0.15, CZ), "#0f6f73");
  add(box(HW * 2 - 0.1, 0.06, 0.66, 0, 1.11, CZ), "#c08a52");
  const sign = drawBoard(s.name, s.sub, "#fdf3d7", "#e4572e", "#0f4c5c");
  const [nx, nz] = at(0, CZ + 0.262);
  atlas.add("surf:" + s.name, 512, 190, sign, 2.2, 0.82, nx, 0.6, nz, rot);
  add(box(2.5, 0.92, 0.06, 0, POST + 0.5, HD + 0.72), "#0f4c5c");
  const [rx1, rz1] = at(0, HD + 0.76);
  atlas.add("surf:" + s.name, 512, 190, sign, 2.42, 0.86, rx1, POST + 0.5, rz1, rot);
  add(box(0.06, 0.92, 2.5, HW + 0.72, POST + 0.5, 0), "#0f4c5c");
  const [rx2, rz2] = at(HW + 0.76, 0);
  atlas.add("surf:" + s.name, 512, 190, sign, 2.42, 0.86, rx2, POST + 0.5, rz2, rot + Math.PI / 2);
  // the prices on a board hung behind the counter, under the back beam, towards the front
  const prices = boards?.add();
  parts.push([boardPart(place(box(2.36, 1.3, 0.05, 0, 1.72, -HD + 0.1), x, z, rot), prices), "#6a4a30"]);
  const [px, pz] = at(0, -HD + 0.135);
  atlas.add("surf-prices", 640, 352, drawChalk(s.prices[0], s.prices.slice(1)), 2.28, 1.24, px, 1.72, pz, rot, false, prices);
  // The day's report on the walkway side of the counter, facing both the steps and the counter approach.
  {
    const bx = HW + 0.95, bz = HD + 0.55, a = 0.16;
    const report = boards?.add();
    // (its face upright, a leg leaning out behind it: its top just behind the face, its foot 0.45 m further back; it
    // turns about its foot, so at -0.03 its top stood 0.4 m in front of the chalk, across the report, docs/SIGNS.md)
    const turn = (g: THREE.BufferGeometry) => g.rotateY(a).translate(bx, 0, bz);
    const reportPart = (g: THREE.BufferGeometry, c: string) => parts.push([boardPart(place(turn(g), x, z, rot), report), c]);
    reportPart(box(1.12, 1.42, 0.05, 0, 0.78, 0), "#7a5a3c");
    reportPart(box(1.0, 1.4, 0.04, 0, 0.7, 0).rotateX(0.3).translate(0, 0, -0.47), "#6a4a30");
    for (const sx of [-1, 1]) reportPart(box(0.06, 0.1, 0.06, sx * 0.48, 0.05, 0), "#6a4a30");
    const o = new THREE.Vector3(0, 0, 0.032).applyAxisAngle(new THREE.Vector3(0, 1, 0), a);
    const [cx, cz] = at(bx + o.x, bz + o.z);
    atlas.add("surf-report", 448, 560, drawChalk(s.report[0], s.report.slice(1)), 1.04, 1.3, cx, 0.8, cz, rot + a, false, report);
    const [fx, fz] = at(bx, bz);
    col.addCircle(fx, fz, 0.62).vault = 1.49;
  }
  // surfboards standing in a rack along the seaward side (local −x), their noses up, leaning in against its rail
  const BOARDS: [string, string, number][] = [["#ffd23f", "#e4572e", 2.75], ["#ff6b6b", "#fff7e6", 2.3], ["#2ec4b6", "#fff7e6", 2.6], ["#fdfcf7", "#1f6fd1", 1.95], ["#f78fb3", "#3d348b", 2.45], ["#7ac143", "#fff7e6", 2.2]];
  add(box(0.07, 0.07, HD * 2 - 0.3, -HW - 0.32, 1.25, -0.1), "#7a5a3c");
  add(box(0.07, 0.07, HD * 2 - 0.3, -HW - 0.32, 0.12, -0.1), "#7a5a3c");
  for (const sz of [-1, 1]) add(cyl(0.05, 0.05, 1.3, -HW - 0.32, 0.65, -0.1 + sz * (HD - 0.2), 6), WOOD);
  BOARDS.forEach(([deck, stripe, len], i) => {
    for (const [g, c] of surfboardParts(len, 0.54, deck, stripe)) {
      // stood on its tail, its deck out to the sea, leaning in a little
      g.translate(0, 0, len / 2).rotateX(-Math.PI / 2).rotateZ(-0.1).rotateY(Math.PI / 2 + ((i % 3) - 1) * 0.05).translate(-HW - 0.5, 0.1, -HD + 0.55 + i * 0.62);
      add(g, c);
    }
  });
  // two paddleboards (longer, wider) against the back with their paddles, and a life jacket or two on the back posts
  for (const [i, deck, stripe] of [[0, "#fdfcf7", "#17a2a2"], [1, "#ffb703", "#fdfcf7"]] as [number, string, string][]) {
    for (const [g, c] of surfboardParts(3.15, 0.8, deck, stripe, 0.11)) {
      g.translate(0, 0, 1.575).rotateX(-Math.PI / 2).rotateX(0.1).rotateY(Math.PI).translate(-0.48 + i * 0.96, 0.1, -HD - 0.36);
      add(g, c);
    }
    const pxl = -1.12 + i * 2.2;
    add(cyl(0.02, 0.02, 2.0, pxl, 1.1, -HD - 0.3, 5), "#3a3a3a");
    add(box(0.19, 0.44, 0.03, pxl, 0.32, -HD - 0.3), i ? "#17a2a2" : "#e4572e");
    add(box(0.1, 0.03, 0.03, pxl, 2.1, -HD - 0.3), "#3a3a3a");
  }
  for (const [sx, c] of [[-1, "#ff7b00"], [1, "#ffd23f"]] as [number, string][]) {
    add(box(0.4, 0.5, 0.14, sx * (HW - 0.34), 1.5, -HD + 0.24), c);
    add(box(0.12, 0.5, 0.15, sx * (HW - 0.34), 1.5, -HD + 0.245), "#26302c");
    add(box(0.42, 0.05, 0.16, sx * (HW - 0.34), 1.36, -HD + 0.24), "#f4f1ea");
  }
  // snorkel gear: masks with their snorkels on the counter, fins in pairs on pegs under the side beam and in a crate
  for (const [i, c] of ["#1f6fd1", "#e4007c", "#ffd23f"].entries()) {
    const mx0 = -0.85 + i * 0.36;
    add(box(0.2, 0.1, 0.09, mx0, 1.2, CZ + 0.12), c);
    add(box(0.16, 0.065, 0.02, mx0, 1.2, CZ + 0.17), "#1b2a33");
    add(cyl(0.014, 0.014, 0.3, mx0 + 0.12, 1.3, CZ + 0.1, 5), c);
  }
  add(box(0.5, 0.3, 0.38, 0.72, 1.29, CZ), "#b07a46");
  for (const [i, c] of ["#ff6b6b", "#2ec4b6", "#ffd23f", "#1f6fd1"].entries()) add(box(0.085, 0.4, 0.2, 0.55 + i * 0.11, 1.4, CZ + (i % 2) * 0.04), c);
  for (const [i, c] of ["#2ec4b6", "#ff6b6b", "#ffd23f", "#1f6fd1", "#f78fb3"].entries()) {
    const fz = -1.3 + i * 0.6;
    for (const d of [-0.07, 0.07]) {
      add(box(0.03, 0.26, 0.11, HW + 0.02, POST - 0.36, fz + d), c);
      add(box(0.03, 0.3, 0.17, HW + 0.02, POST - 0.62, fz + d), c);
    }
  }
  // nobody walks in under it: the counter, the floor behind it, the rack, the boards against the back
  blockRect(col, x, z, rot, -HW - 0.75, HW + 0.1, -HD - 0.55, HD + 0.1, "counter");
  // the kayak on the sand: a sit-on-top in mango, its paddle across it
  {
    const [kx, kz, kr] = s.kayak;
    const put = (g: THREE.BufferGeometry, c: THREE.ColorRepresentation) => parts.push([place(g, kx, kz, kr), c]);
    put(new THREE.SphereGeometry(1, 10, 6).scale(0.36, 0.2, 1.75).translate(0, 0.2, 0), "#ffb703");
    put(new THREE.SphereGeometry(1, 8, 4).scale(0.3, 0.07, 1.5).translate(0, 0.37, 0), "#f48c06");
    put(box(0.4, 0.05, 0.62, 0, 0.4, -0.2), "#3a3a3a");
    put(box(0.36, 0.22, 0.05, 0, 0.5, -0.5), "#3a3a3a");
    put(cyl(0.02, 0.02, 2.1, 0, 0, 0, 5).rotateZ(Math.PI / 2).rotateY(0.5).translate(0, 0.45, 0.45), "#3a3a3a");
    for (const sd of [-1, 1]) put(box(0.34, 0.03, 0.16, sd * 1.05, 0, 0).rotateY(0.5).translate(0, 0.45, 0.45), "#17a2a2");
    // Molded foot pads, foredeck bungees and a small access hatch inside the original kayak envelope.
    for (const side of [-1, 1]) {
      put(new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2).scale(0.066, 1, 0.20)
        .translate(side * 0.11, 0.438, 0.25), "#405c57");
      for (const pz of [0.16, 0.34]) put(new THREE.PlaneGeometry(0.10, 0.012).rotateX(-Math.PI / 2)
        .translate(side * 0.11, 0.439, pz), "#789187");
    }
    put(cyl(0.11, 0.13, 0.025, 0, 0.425, 1.10, 8), "#506660");
    put(new THREE.CircleGeometry(0.07, 8).rotateX(-Math.PI / 2).translate(0, 0.4385, 1.10), "#a4b7a8");
    for (const angle of [-0.5, 0.5]) put(box(0.30, 0.01, 0.012, 0, 0, 0).rotateY(angle)
      .translate(0, 0.444, 0.72), "#354b49");
    for (const d of [-1.1, 0, 1.1]) col.addCircle(kx + Math.sin(kr) * d, kz + Math.cos(kr) * d, 0.5);
  }
}

/** A woven band on the original closed ten-sided roll; the open sections share only their rim edges. */
export function rolledTowelParts(color: string): Part[] {
  const parts: Part[] = [];
  const stripe = color === "#fff6e5" ? "#557d77" : "#e7d8b6";
  for (const [lo, hi, ink] of [[-0.22, 0.08, color], [0.08, 0.15, stripe], [0.15, 0.22, color]] as const) {
    parts.push([new THREE.CylinderGeometry(0.115, 0.115, hi - lo, 10, 1, true).translate(0, (lo + hi) / 2, 0), ink]);
  }
  // Rotate the circles to the cylinder's sin/cos vertex phase, retaining its two original end faces.
  parts.push([new THREE.CircleGeometry(0.115, 10).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(0, 0.22, 0), color]);
  parts.push([new THREE.CircleGeometry(0.115, 10).rotateX(Math.PI / 2).rotateY(-Math.PI / 2).translate(0, -0.22, 0), color]);
  return parts;
}

/** All opaque pool furniture and the tiled basin join the town's existing static batches. */
export function hotelPool(parts: Part[], flat: Part[], col: Colliders) {
  const { x, z, steps, deck, bench, halfWidth: w, halfLength: d, shallow, deep, water } = HOTEL_POOL;
  const coping = "#f7ead5", tile = "#5dacc1", deepTile = "#318ca7";
  const addBox = (target: Part[], color: string, px: number, y: number, pz: number, width: number, height: number, length: number) =>
    target.push([box(width, height, length, x + px, y, z + pz), color]);

  // Continuous course joints stay sharp where the ground canvas's small flags are viewed at a low angle.
  const north = z + deck.north, course = 0.55, joint = 0.035;
  for (const [x0, z0, x1, z1] of hotelPoolDeckPads()) {
    for (let row = Math.ceil((z0 - north) / course); north + row * course < z1; row++) {
      const top = north + row * course;
      flat.push([groundFace([[x0, top], [x1, top], [x1, Math.min(z1, top + joint)],
        [x0, Math.min(z1, top + joint)]]).translate(0, 0.006, 0), "#b6a58b"]);
    }
  }

  // Back and side walls of the basin, with separately laid coping tiles.
  const stepL = steps.x - steps.width / 2, stepR = steps.x + steps.width / 2;
  const rim = (ax: number, az: number, bx: number, bz: number) => {
    const length = Math.hypot(bx - ax, bz - az);
    const wx = ax === bx ? 0.28 : length, wz = az === bz ? 0.28 : length;
    addBox(flat, tile, (ax + bx) / 2, deep / 2, (az + bz) / 2, wx, -deep, wz);
    col.addBox(x + (ax + bx) / 2, z + (az + bz) / 2, wx, wz, "pool-rim", "carRim");
    const tiles = Math.ceil(length / 0.5);
    // A pale grout bed and a row of glazed blue tiles just under the coping lip.
    const side = ax === bx;
    addBox(flat, "#b1dace", (ax + bx) / 2, water - 0.018, (az + bz) / 2,
      side ? 0.316 : length, 0.218, side ? length : 0.316);
    const glaze = ["#145978", "#278ba1", "#176481", "#348e9b"];
    for (let i = 0; i < tiles; i++) {
      const f = (i + 0.5) / tiles;
      addBox(flat, glaze[i % glaze.length], ax + (bx - ax) * f, water - 0.018, az + (bz - az) * f,
        side ? 0.33 : length / tiles - 0.023, 0.18, side ? length / tiles - 0.023 : 0.33);
      addBox(flat, i % 3 === 0 ? "#fdf1dc" : coping, ax + (bx - ax) * f, 0.028, az + (bz - az) * f,
        ax === bx ? 0.42 : length / tiles - 0.018, 0.08, az === bz ? 0.42 : length / tiles - 0.018);
    }
  };
  rim(-w, -d, w, -d);
  rim(-w, -d, -w, d);
  rim(w, -d, w, d);
  rim(-w, d, stepL, d);
  rim(stepR, d, w, d);

  // Bent stainless rails, deck sockets and three treads, all in the basin batch.
  const ladderZ = -2.85, railX = -w + 0.39;
  for (const pz of [ladderZ - 0.37, ladderZ + 0.37]) {
    const profile = [[-w - 0.42, 0.06], [-w - 0.42, 0.48], [-w - 0.34, 0.67],
      [-w - 0.13, 0.72], [railX - 0.09, 0.54], [railX, 0.31], [railX, -1.23]];
    const rail = new THREE.CatmullRomCurve3(profile.map(([px, y]) => new THREE.Vector3(x + px, y, z + pz)));
    flat.push([new THREE.TubeGeometry(rail, 22, 0.049, 10, false), "#96afba"]);
    flat.push([new THREE.TubeGeometry(rail, 22, 0.018, 6, false).translate(0.032, 0.02, 0.027), "#f1faf6"]);
    flat.push([cyl(0.095, 0.12, 0.055, x - w - 0.42, 0.055, z + pz), "#859da5"]);
  }
  for (const y of [0.03, -0.44, -0.91]) {
    addBox(flat, "#869fac", railX, y, ladderZ, 0.17, 0.065, 0.75);
    addBox(flat, "#d9eeee", railX + 0.065, y + 0.021, ladderZ, 0.043, 0.052, 0.75);
  }

  // Floor panels follow the same shelf and slope as the walking surface.
  for (const [a, b, ya, yb, color] of [
    [-d, -2.2, deep, deep, deepTile], [-2.2, 0.5, deep, shallow, tile], [0.5, d, shallow, shallow, "#a0dae0"],
  ] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute([
      x - w, ya, z + a, x + w, ya, z + a, x - w, yb, z + b, x + w, yb, z + b,
    ], 3));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    g.computeVertexNormals();
    flat.push([g, color]);
  }
  // A submerged bench along the east wall gives the two older children a place to stand.
  addBox(flat, "#8bc8d1", (bench.x0 + bench.x1) / 2, (bench.y + shallow) / 2, (bench.z0 + bench.z1) / 2,
    bench.x1 - bench.x0, bench.y - shallow, bench.z1 - bench.z0);
  addBox(flat, "#b4dade", bench.x0 + 0.06, bench.y + 0.005, (bench.z0 + bench.z1) / 2, 0.11, 0.01, bench.z1 - bench.z0);

  for (let i = 0; i < 4; i++) {
    const length = (d - steps.foot) / 4, pz = steps.foot + length * (i + 0.5);
    const top = hotelPoolBed(x + steps.x, z + pz);
    addBox(flat, i % 2 ? "#d8eff0" : "#c3e6e8", steps.x, (top + shallow) / 2, pz, steps.width, top - shallow, length);
    addBox(flat, "#80bac2", steps.x, top + 0.004, pz - length / 2 + 0.035, steps.width, 0.008, 0.045);
  }

  const wall = (px: number, pz: number, width: number, length: number) => {
    addBox(parts, "#f2dfbf", px, 0.38, pz, width, 0.76, length);
    addBox(parts, "#bb7958", px, 0.76, pz, width + 0.12, 0.18, length + 0.12);
    col.addBox(x + px, z + pz, width, length);
  };
  const span = deck.south - deck.north;
  for (const px of [-deck.halfWidth, deck.halfWidth]) wall(px, (deck.north + deck.south) / 2, 0.25, span);
  wall(0, deck.north, deck.halfWidth * 2, 0.25);
  const gapL = 0.2, gapR = 2.7;
  wall((gapL - deck.halfWidth) / 2, deck.south, gapL + deck.halfWidth, 0.25);
  wall((gapR + deck.halfWidth) / 2, deck.south, deck.halfWidth - gapR, 0.25);

  for (const [i, px] of [-4.3, -1.55, 1.25, 4.05].entries()) {
    const pz = -6.75, color = ["#38aab4", "#ee8056", "#ee8056", "#38aab4"][i];
    addBox(parts, "#b57b55", px, 0.22, pz, 0.95, 0.34, 2);
    addBox(parts, color, px, 0.43, pz + 0.34, 1, 0.14, 1.24);
    parts.push([new THREE.BoxGeometry(1, 0.15, 0.91).rotateX(0.58).translate(x + px, 0.64, z + pz - 0.62), color]);
    addBox(parts, "#fff4df", px, 0.49, pz + 0.77, 0.96, 0.05, 0.23);
    col.addBox(x + px, z + pz, 1, 2.05);
  }
  for (const px of [-2.95, 2.65]) {
    const pz = -7.5;
    // A cool core and a lighter edge extend beyond the feet, in the afternoon sun's north-east direction.
    for (const [scale, height, color] of [[1, 0.008, "#b5ada0"], [0.78, 0.009, "#929e96"]] as const) {
      flat.push([new THREE.CircleGeometry(1, 8).rotateZ(Math.PI / 8).rotateX(-Math.PI / 2)
        .scale(0.86 * scale, 1, 0.49 * scale).translate(x + px + 0.8, height, z + pz - 0.48), color]);
    }
    parts.push([cyl(0.035, 0.045, 2.45, x + px, 1.23, z + pz, 8), "#9b704f"]);
    parts.push([cyl(0.29, 0.38, 0.12, x + px, 0.06, z + pz, 8), "#bda485"]);
    const ribs = 10;
    for (let i = 0; i < ribs; i++) {
      const a = i * Math.PI * 2 / ribs, b = (i + 1) * Math.PI * 2 / ribs;
      const color = i % 2 ? "#fff4df" : px < 0 ? "#239b9a" : "#ed7954";
      const hem = i % 2 ? "#dfd2bb" : px < 0 ? "#80c1b2" : "#e8b08a";
      const below = i % 2 ? "#bcb59e" : px < 0 ? "#438e83" : "#bb7859";
      const point = (angle: number, t: number) => [x + px + Math.cos(angle) * 1.55 * t, 2.85 - 0.55 * t, z + pz + Math.sin(angle) * 1.55 * t];
      // Split the old planar wedge at 90% radius: a fabric hem, with the same peak and rim.
      for (const [positions, indices, top, bottom] of [
        [[x + px, 2.85, z + pz, ...point(b, 0.9), ...point(a, 0.9)], [0, 1, 2], color, color],
        [[...point(a, 0.9), ...point(b, 0.9), ...point(b, 1), ...point(a, 1)], [0, 1, 2, 0, 2, 3], hem, below],
      ] as [number[], number[], string, string][]) {
        const canopy = new THREE.BufferGeometry();
        canopy.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
        canopy.setIndex(indices);
        const underside = canopy.clone();
        underside.setIndex(indices.flatMap((_, j) => j % 3 ? [] : [indices[j], indices[j + 2], indices[j + 1]]));
        canopy.computeVertexNormals(); underside.computeVertexNormals();
        parts.push([canopy, top], [underside, bottom]);
      }
    }
    col.addCircle(x + px, z + pz, 0.3);
  }

  const towelX = -4.7, towelZ = 3.75;
  for (const h of [0.23, 0.61, 0.99]) {
    addBox(parts, "#bc8258", towelX, h, towelZ, 1.12, 0.09, 0.58);
    for (const [j, color] of ["#fff6e5", "#38aab4", "#f6a853"].entries()) {
      for (const [g, ink] of rolledTowelParts(color)) parts.push([g.rotateX(Math.PI / 2)
        .translate(x + towelX + (j - 1) * 0.31, h + 0.155, z + towelZ), ink]);
    }
  }
  for (const dx of [-0.49, 0.49]) addBox(parts, "#995e40", towelX + dx, 0.57, towelZ, 0.12, 1.14, 0.6);
  col.addBox(x + towelX, z + towelZ, 1.12, 0.6);

  const random = rand(929);
  for (const [px, pz] of [[-4.8, 5.9], [4.8, 5.9]]) {
    parts.push([cyl(0.48, 0.35, 0.54, x + px, 0.27, z + pz, 9), "#cc805b"]);
    parts.push([cyl(0.5, 0.5, 0.08, x + px, 0.51, z + pz, 9), "#e6a478"]);
    const palm: Part[] = [];
    farPalm(palm, random, 0, 0, 4.2, px < 0 ? 1.6 : -1.6, 0.12);
    for (const [g, color] of palm) parts.push([g.scale(0.39, 0.39, 0.39).translate(x + px, 0.5, z + pz), color]);
    col.addCircle(x + px, z + pz, 0.48);
  }

  POOLS.push({ bounds: hotelPoolBounds(), y: water, bed: hotelPoolBed });
}

function poolFloats() {
  const material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  const panels: Part[] = [];
  const arc = Math.PI / 4;
  for (let i = 0; i < 8; i++) {
    panels.push([new THREE.TorusGeometry(0.42, 0.142, 10, 4, arc).rotateZ(i * arc).rotateX(-Math.PI / 2),
      i % 2 === 0 ? "#ff805f" : "#ffebbd"]);
  }
  const ring = new THREE.Mesh(colourMerge(panels), material);
  const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(-0.83, 0.08, 0.21),
    new THREE.Vector3(-0.12, -0.075, -0.54), new THREE.Vector3(0.83, 0.055, 0.09));
  const noodleParts: Part[] = [[new THREE.TubeGeometry(curve, 18, 0.099, 10, false), "#efcf42"]];
  for (const end of [0, 1]) {
    const tip = curve.getPoint(end), dir = curve.getTangent(end).multiplyScalar(end === 0 ? -1 : 1);
    const rot = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir);
    noodleParts.push([new THREE.RingGeometry(0.034, 0.099, 10).applyQuaternion(rot).translate(tip.x, tip.y, tip.z), "#ffe98c"]);
  }
  return { ring, noodle: new THREE.Mesh(colourMerge(noodleParts), material) };
}

export function hotelPoolWater() {
  const { x, z, halfWidth, halfLength, water } = HOTEL_POOL;
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      tick: { value: 0 },
      bathers: { value: POOL_KIDS.map((kid) => new THREE.Vector2(POOL_CIRCLE[kid].x - x, POOL_CIRCLE[kid].z - z)) },
    },
    vertexShader: `varying vec2 point, below;
      void main() {
        point = uv;
        vec3 ray = normalize((modelMatrix * vec4(position, 1.0)).xyz - cameraPosition);
        vec3 bent = refract(ray, vec3(0.0, 1.0, 0.0), 0.75);
        below = bent.xz / max(0.5, -bent.y);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec2 point, below; uniform float tick; uniform vec2 bathers[3];
      void main() {
        vec2 size = vec2(${(halfWidth * 2).toFixed(1)}, ${(halfLength * 2).toFixed(1)});
        vec2 at = vec2(point.x - 0.5, 0.5 - point.y) * size;
        float depth = mix(1.85, 1.04, smoothstep(-2.2, 0.5, at.y));
        vec2 floorAt = at + below * depth;
        // The shared edges of two offset grids make a net of sunlight. Bend the
        // cells slowly and soften the light where the ray reaches the wall.
        vec2 p = floorAt * 1.26;
        p += 0.25 * sin(p.yx * 1.65 + vec2(0.29, -0.22) * tick)
           + 0.13 * cos(p.yx * 3.06 + p * 0.8 - 0.32 * tick);
        vec2 cell = vec2(1.0, 1.732);
        vec2 a = mod(p, cell) - 0.5 * cell;
        vec2 b = mod(p + 0.5 * cell, cell) - 0.5 * cell;
        vec2 q = abs(dot(a, a) < dot(b, b) ? a : b);
        float edge = max(q.x, dot(q, vec2(0.5, 0.866)));
        float light = smoothstep(0.425, 0.495, edge) * (0.58 + 0.34 * sin(p.x * 2.3 + p.y));
        vec2 margin = size * 0.5 - abs(floorAt);
        light *= smoothstep(0.1, 0.6, min(margin.x, margin.y));
        float wake = 0.0;
        for (int i = 0; i < 3; i++) {
          vec2 d = at - bathers[i];
          float phase = fract(tick * 0.62 + float(i) * 0.37);
          float rim = (i == 2 ? 0.38 : 0.21) + 0.27 * phase;
          float ring = 1.0 - smoothstep(0.015, 0.045, abs(length(d) - rim));
          wake += ring * sin(phase * 3.14159) * (0.55 + 0.45 * sin(d.x * 11.0 + d.y * 13.0 + tick * 2.0));
        }
        float shelf = smoothstep(0.35, 0.7, 1.0 - point.y);
        vec3 color = mix(vec3(0.018, 0.24, 0.35), vec3(0.035, 0.49, 0.50), shelf);
        gl_FragColor = vec4(color + vec3(0.23, 0.27, 0.21) * light + wake * 0.18, 0.64 - shelf * 0.09);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(halfWidth * 2, halfLength * 2).rotateX(-Math.PI / 2), material);
  mesh.name = "hotel-pool-water";
  mesh.userData.thin = true;
  mesh.position.set(x, water, z);
  mesh.renderOrder = 2;
  const { ring, noodle } = poolFloats();
  mesh.add(ring, noodle);
  const update = (time: number) => {
    const t = poolMotionPreference?.matches ? 0 : time;
    material.uniforms.tick.value = t;
    ring.position.set(-0.57 + 0.19 * Math.sin(t * 0.31), 0.038 + 0.018 * Math.sin(t * 1.7), -2.84 + 0.14 * Math.cos(t * 0.37));
    ring.rotation.set(0.055 * Math.sin(t * 1.2), 0.28 + 0.34 * Math.sin(t * 0.27), 0.044 * Math.cos(t * 1.55));
    noodle.position.set(-1.62 + 0.17 * Math.cos(t * 0.29), 0.023 + 0.015 * Math.sin(t * 1.4), -1.23 + 0.14 * Math.sin(t * 0.4));
    noodle.rotation.y = -0.68 + 0.23 * Math.sin(t * 0.36);
  };
  update(0);
  return { mesh, update };
}
