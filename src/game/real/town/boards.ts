// The town's changing sheets. Only the timber and iron belong to this look. The game keeps
// the canvas, including while it repaints it at midnight or after a picture has arrived.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import type { AdBoard } from "../../ads/board";
import type { AdSpot } from "../../ads/spots";
import { BOARD } from "../../noticeboard/prop";
import { Kit, type RGB } from "../kit";
import { materials, paneMaterial, type Look } from "../materials";
import { fieldOf, type Field } from "../person";
import { SEE } from "../see";
import { groundY } from "./ground";

const puerto = EDITION.id === "es";
const NOTICE = puerto ? BOARD : { ...BOARD, z: -22.55 };

export interface BoardSource {
  notice?: THREE.Texture | null;
  spots: readonly AdSpot[];
  reading(): string | undefined;
  reducedMotion(): boolean;
  ad(id: string): AdBoard["mesh"] | undefined;
}

const timber = puerto ? "wood" : "oak";
const honey: RGB = puerto ? [0.92, 0.88, 0.72] : [0.65, 0.37, 0.16], dark: RGB = puerto ? [0.12, 0.39, 0.36] : [0.29, 0.13, 0.048], iron: RGB = puerto ? [0.055, 0.25, 0.26] : [0.045, 0.054, 0.05];
const sides = [-1, 1];

// A little gable over the page. The visible tacks line up with the ones painted on the paper.
function noticeFrame(k: Kit, w: number, h: number, floor: number) {
  const top = h / 2 + 0.09;
  k.box(timber, 0, -h / 2, -0.07, w, h, 0.14, { tint: dark, bevel: 0.008 });
  for (const s of sides) {
    const post = s * (w / 2 + 0.057);
    k.box(timber, post, floor - 0.04, -0.06, 0.13, top - floor + 0.09, 0.18, { tint: honey, bevel: 0.009 });
    k.box("steel", post, floor - 0.01, -0.06, 0.15, 0.18, 0.2, { tint: iron, bevel: 0.008 });
    k.box(timber, 0, s * (h / 2 + 0.048) - 0.054, -0.05, w, 0.108, 0.16, { tint: honey, bevel: 0.009 });
    k.box(timber, 0, s * (h / 2 + 0.09) - 0.022, -0.045, w + 0.32, 0.044, 0.23, { tint: dark, bevel: 0.008 });
    for (const t of sides) {
      const y = t * (h / 2 + 0.043);
      k.tube("steel", [[post, y, 0.029], [post, y, 0.041]], 0.019, 6, { tint: iron });
    }
    const tx = s * w * (0.5 - 22 / (puerto ? 336 : 384)), ty = h * (0.5 - 21 / 256);
    k.tube("steel", [[tx, ty, 0], [tx, ty, 0.015]], 0.018, 8, { tint: [0.88, 0.48, 0.12] });
    // The dry leaves lie over a timber rail, with their tips clear of the page.
    const half = w / 2 + 0.24;
    k.box(timber, 0, top, -0.05 + s * 0.27, 2 * half, 0.062, 0.065, { tint: honey, bevel: 0.007 });
    if (puerto) {
      for (let i = 0; i < 28; i++) {
        const a = half * (i / 14 - 1), l = 0.39 + 0.035 * Math.sin(i * 3.8);
        k.rect("thatch", [a * s, top + 0.24 - l * 0.56, -0.05 + s * l], [half / 14 * s, 0, 0], [0, l * 0.56, -s * l],
          { tint: [0.84 + 0.09 * Math.cos(i * 7), 0.70, 0.48] });
      }
    } else k.rect("cedar", [-half * s, top + 0.025, -0.05 + s * 0.37], [2 * half * s, 0, 0], [0, 0.21, -s * 0.37]);
    k.rect(timber, [half * s, top + 0.024, -0.05 + s * 0.37], [-2 * half * s, 0, 0], [0, 0.21, -s * 0.37], { tint: dark });
    k.poly(timber, [s * (half - 0.018), top, -0.05], [0, 0, -s], [0, 1, 0],
      [[-0.355, 0], [0.355, 0], [0.355, 0.03], [0, 0.233], [-0.355, 0.03]], [], { tint: honey });
  }
  k.box("steel", 0, top + 0.211, -0.05, w + 0.5, 0.043, 0.078, { tint: iron, bevel: 0.008 });
}

// Grey at the feet from salt and road dust. A pair of braces across the back of the big sign.
function stand(k: Kit, w: number, h: number, floor: number, big: boolean) {
  const b = big ? 0.235 : 0.125, top = h / 2, span = w * 0.35;
  for (const s of sides) {
    // The desert sign straddles the verge and the lower road.
    const x = s * span, foot = floor - (big && puerto ? 0.15 : 0);
    k.box("wood", x, foot - 0.11, -b, b, top - foot + 0.11, b, { tint: puerto ? honey : [0.76, 0.61, 0.42], bevel: 0.012 });
    k.box("steel", x, foot - 0.04, -b, b + 0.026, b * 1.65, b + 0.026, { tint: [0.16, 0.16, 0.15], bevel: 0.009 });
    k.box("wood", 0, s * top - 0.06, -b / 2, w + b, 0.12, b, { tint: honey, bevel: 0.009 });
    if (!big) continue;
    k.tube("steel", [[-x, -top, -0.375], [x, top, -0.375]], 0.035, 5, { tint: iron });
    // The enamel reflectors turn down from bent steel arms over the cornice.
    const u = s * w * 0.26;
    k.tube("steel", [[u, top, -0.21], [u, top + 0.47, -0.21], [u, top + 0.58, -0.10],
      [u, top + 0.58, 0.66], [u, top + 0.49, 0.75], [u, top + 0.4, 0.75]], 0.031, 7, { tint: iron });
    k.lathe("steel", u, top + 0.28, 0.75, [[0.235, 0], [0.24, 0.03], [0.1, 0.14], [0.08, 0.21], [0, 0.21]], 12, { tint: iron });
    k.lathe("milk", u, top + 0.28, 0.75, [[0, -0.024], [0.226, 0.004]], 12, { tint: [1.15, 0.98, 0.72], noCast: true });
  }
  if (big) {
    k.box("wood", 0, top, -0.066, w + 0.33, 0.115, 0.31, { tint: dark, bevel: 0.015 });
    k.box(timber, 0, top + 0.10, -0.06, w + 0.45, 0.085, 0.39, { tint: honey, bevel: 0.011 });
    k.box("steel", 0, top + 0.18, -0.06, w + 0.52, 0.038, 0.44, { tint: iron, bevel: 0.008 });
  }
}

function casework(k: Kit, spot: AdSpot) {
  const [w, h] = spot.size, big = spot.kind === "billboard" && spot.size[0] > 5, lit = spot.lightbox;
  const narrow = puerto && spot.id === "library-door";
  const rail = narrow ? 0.022 : big ? 0.095 : spot.kind === "bus-back" ? 0.032 : 0.052;
  const depth = narrow ? 0.034 : lit ? 0.12 : big ? 0.105 : 0.063;
  k.box("steel", 0, -h / 2, -depth / 2, w, h, depth, { tint: iron });
  for (const s of sides) {
    const edge = (l: number) => s * (l + rail) / 2, bevel = 0.006;
    k.box("steel", edge(w), -h / 2 - rail, 0.018 - depth / 2, rail, h + 2 * rail, depth + 0.036, { tint: iron, bevel });
    k.box("steel", 0, edge(h) - rail / 2, 0.018 - depth / 2, w, rail, depth + 0.036, { tint: iron, bevel });
    if (lit) {
      const o = { tint: [2.4, 1.91, 1.25] as RGB, noCast: true };
      k.rect("glow", [s * (w / 2 + 0.011) - 0.008, -h / 2, 0.038], [0.016, 0, 0], [0, h, 0], o);
      k.rect("glow", [-w / 2 - 0.019, s * (h / 2 + 0.011) - 0.008, 0.038], [w + 0.038, 0, 0], [0, 0.016, 0], o);
    }
    for (const t of sides) {
      const u = edge(w), v = t * (h / 2 - 0.04);
      k.tube("steel", [[u, v, 0.035], [u, v, 0.043]], rail * 0.19, 6, { tint: [0.37, 0.26, 0.12], pc: true });
    }
  }
  if (!big && !narrow) k.rect("pane", [-w / 2, -h / 2, 0.022], [w, 0, 0], [0, h, 0], { noCast: true });
  if (puerto) {
    // Bridge the gap over the sill, window trim, or the cabinet behind the museum print.
    const gap = ({ "library-door": 0.175, "karaoke-booth": 0.22, "cinema-entrance": 0.12, "terminal-lightbox": 0.06,
      "mercado-poster": 0.24 } as Record<string, number>)[spot.id];
    if (gap) for (const s of sides) k.box("steel", spot.id === "mercado-poster" ? 0.12 : 0, s * h * 0.34 - 0.042, -depth - gap / 2, w * 0.64, 0.084, gap + 0.012, { tint: iron });
  }
  if (spot.id === "oak-stop" || spot.id === "ceiba-stop") {
    // Hung from the roof, tied back to the two uprights on either side of the glass.
    for (const s of sides) {
      if (puerto) k.box("steel", s * (w / 2 - 0.07), h / 2, -0.03, 0.05, 0.14, 0.05, { tint: iron });
      else k.box("steel", s * (w / 2 + 0.02), -0.38, 0.174, 0.04, 0.044, 0.42, { tint: iron });
    }
  }
}

// When there is no advertiser, a two-colour town print. No catalogue or network request of its own.
const notices: Record<string, [string, string]> = {
  "oak-stop": ["City buses", "Oak Avenue"],
  "main-street-billboard": ["Maple Harbor", "Visit the waterfront"],
  "library-door": ["Public library", "Find your next book"],
  "cafe-window": ["Sunny Cup", "Coffee and pastries"],
  "surf-school": ["Surf school", "Lessons and rentals"],
  "town-hall-door": ["Town Hall", "Community notices"],
  "airport-lightbox": ["Airport", "Departures"],
  "station-lightbox": ["Union Station", "Trains and buses"],
  "station-bus-back": ["City buses", "Downtown"],
  "karaoke-booth": ["Karaoke", "Sing at Sunny Cup"],
  "cinema-entrance": ["Cinema", "At the museum"],
  "hotel-lobby": ["Welcome", "Explore the harbor"],
};

function townPrint({ id, size: [w, h] }: AdSpot) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = Math.round(512 * h / w);
  const g = c.getContext("2d")!, W = c.width, H = c.height, s = Math.min(W, H);
  const [title, line] = notices[id] ?? ["Maple Harbor", "Welcome"];
  const ink = "#143c42", paper = "#ffedc8", red = "#b2402e";
  g.fillStyle = paper; g.fillRect(0, 0, W, H);
  g.strokeStyle = ink; g.lineWidth = 5; g.strokeRect(12, 12, W - 24, H - 24);
  g.fillStyle = ink; g.fillRect(23, H * 0.58, W - 46, H * 0.42 - 23);
  g.save(); g.translate(W / 2, H * 0.58); g.scale(s, s);
  const path = (d: string, color: string) => { g.fillStyle = color; g.fill(new Path2D(d)); };
  g.fillStyle = "#eb9e48"; g.beginPath(); g.arc(0.06, -0.213, 0.184, 0, Math.PI * 2); g.fill();
  path("M-.35 0 L-.20 -.06 L-.05 -.08 L.18 0 M-.146 -.05 L-.118 -.31 H-.056 L-.028 -.05 Z", ink);
  path("M-.14 -.12 L-.133 -.18 L-.048 -.222 L-.04 -.162 Z", paper);
  path("M-.146 -.31 H-.028 V-.29 H-.146 Z M-.129 -.382 L-.088 -.425 L-.046 -.382 Z", red);
  g.fillStyle = ink;
  for (const x of [-0.122, -0.064]) g.fillRect(x, -0.384, 0.013, 0.078);
  path("M.04 -.05 H.33 L.28 -.02 H.08 Z M.19 -.06 V-.234 L.07 -.06 Z M.208 -.06 V-.195 L.29 -.06 Z", ink);
  g.restore(); g.textAlign = "center"; g.fillStyle = paper;
  g.font = "bold " + s * 0.115 + "px Georgia, serif"; g.fillText(title, W / 2, H * 0.738, W * 0.83);
  g.font = "bold " + s * 0.058 + "px sans-serif"; g.fillText(line, W / 2, H * 0.864, W * 0.8);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

function sheet(look: Look, map: THREE.Texture, w: number, h: number, lit = false) {
  const material = materials({ ...look, sheets: { pic: map } })("pic") as THREE.MeshStandardMaterial;
  if (lit) {
    material.emissive.setRGB(0.6, 0.54, 0.44);
    material.emissiveMap = map;
  }
  const page = new THREE.PlaneGeometry(w, h);
  page.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(16).fill(1), 4));
  const mesh = new THREE.Mesh(page, material);
  mesh.receiveShadow = true;
  return mesh;
}

// All distances here are in the face's own axes. Allow for the library porch, the airport
// sconce and bench, and the piers framing the station and town hall. Never move a game mesh.
const offsets: Record<string, [right: number, up: number, out: number]> = puerto ? {
  "trattoria-wall": [-0.15, -0.13, 0],
  "pool-hall-wall": [0, 0.36, -0.008],
  "terminal-lightbox": [-0.08, 0, 0.035],
  "ceiba-stop": [0, 0, -0.32],
  "terminal-coach-back": [-0.12, -0.075, -0.08],
  "mercado-poster": [0, -0.25, 0.25],
  "library-door": [0.28, 0.126, -0.019],
  "karaoke-booth": [-0.12, -0.21, 0.06],
  "cinema-entrance": [0.02, 0.18, 0.14],
} : {
  "oak-stop": [0, -0.012, -0.32],
  "library-door": [0.37, 0.09, 0.09],
  "airport-lightbox": [0, 0.12, 0.37],
  "station-lightbox": [0.35, 0.10, 0.09],
  "town-hall-door": [0, 0, 0.105],
  "surf-school": [0, 0.23, 0],
  "hotel-lobby": [0, 0.05, 0.23],
  "cinema-entrance": [0, -0.245, 0.30],
};

/** Where a print hangs in this town. */
const place = ({ id, facing, position: [a, b, c] }: AdSpot): [x: number, y: number, z: number] => {
  const [u, v, d] = offsets[id] ?? [0, 0, 0];
  return [a + u * Math.cos(facing) + d * Math.sin(facing), b + v, c - u * Math.sin(facing) + d * Math.cos(facing)];
};
/** The same round obstacles as the town's other loose posts (about.ts). */
const row = (x: number, z: number, yaw: number, width: number) => {
  const count = Math.ceil(width / 0.32);
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = width * (i / count - 0.5);
    return { x: x + u * Math.cos(yaw), z: z - u * Math.sin(yaw), r: 0.17 };
  });
};
/** What stops whoever walks there. The strollers' ways are bent round it long before the boards themselves are put up. */
export const standing = (spots: readonly AdSpot[]) => [
  ...row(NOTICE.x, NOTICE.z, NOTICE.rot, NOTICE.width),
  ...spots.filter(s => (s.zone ?? "town") === "town" && s.stand && s.size[0]).flatMap(s => {
    const [x, , z] = place(s);
    return row(x, z, s.facing, s.size[0]);
  }),
];

class Print {
  private original?: AdBoard["mesh"];
  private fallback: THREE.Texture;
  readonly mesh: ReturnType<typeof sheet>;

  constructor(readonly spot: AdSpot, look: Look) {
    this.fallback = puerto ? new THREE.Texture() : townPrint(spot);
    this.mesh = sheet(look, this.fallback, ...spot.size, spot.lightbox);
    if (spot.kind === "wall") {
      // The unprinted part of the game's atlas is clear. Even the ink takes some of the plaster's grain.
      this.mesh.material.transparent = true;
      this.mesh.material.opacity = 0.92;
      this.mesh.material.depthWrite = false;
    }
    this.mesh.visible = !puerto;
    this.mesh.name = "real-ad:" + spot.id;
  }

  update(source: BoardSource) {
    const original = this.original ??= source.ad(this.spot.id);
    const next = (original?.visible && original.material.map) || this.fallback;
    const { material, geometry } = this.mesh;
    if (next === material.map) return;
    this.mesh.visible = !puerto || next !== this.fallback;
    material.map = next;
    if (material.emissiveMap) material.emissiveMap = next;
    // AdBoard puts the printed quad first. Its UVs exclude the frame swatches
    // and change with the high-resolution atlas when one stops to read.
    const dst = geometry.getAttribute("uv"), src = original?.geometry.getAttribute("uv");
    for (let i = 0; i < 4; i++) {
      if (next !== this.fallback && src) dst.setXY(i, src.getX(i), src.getY(i));
      else dst.setXY(i, i % 2, i < 2 ? 1 : 0);
    }
    dst.needsUpdate = true;
  }

  dispose() { this.fallback.dispose(); }
}

export class Boards {
  private group = new THREE.Group();
  private prints: Print[] = [];
  private pages = new Map<string, ReturnType<typeof sheet>>();
  private light?: THREE.Texture;

  constructor(parent: THREE.Object3D, look: Look, private source: BoardSource, private readonly zone = "town", field?: Field | null) {
    const loose = { ...look, lightMap: look.field?.map.clone() ?? null };
    if (field) {
      // A room has six bands of light. Use its above and below pair like the street field.
      const { data, width, height } = field.map.image as { data: Uint8Array; width: number; height: number };
      const n = width * height / 3 * 4;
      const map = new THREE.DataTexture(data.subarray(n, n * 2), width, height / 3);
      map.minFilter = map.magFilter = THREE.LinearFilter;
      map.needsUpdate = true;
      loose.lightMap = map;
      loose.field = { map, at: field.at };
      loose.lightScale = fieldOf(field).uFieldK.value / Math.PI;
    }
    if (loose.lightMap) {
      this.light = loose.lightMap;
      this.light.channel = 1;
    }
    const mats = materials(loose);
    const glass = paneMaterial(loose, true);
    if (zone === "town" && source.notice) {
      const { x, z } = NOTICE;
      const k = new Kit(), w = NOTICE.width, h = 1.22;
      const floor = groundY(x, z);
      k.at(x, floor + 1.63, z, NOTICE.rot, () => noticeFrame(k, w, h, -1.63));
      this.group.add(k.build(mats));
      const page = sheet(loose, source.notice, w, h);
      page.position.set(x, floor + 1.63, z);
      page.rotation.y = NOTICE.rot;
      page.translateZ(0.005);
      page.name = "real-noticeboard";
      this.pages.set("noticeboard", page);
      this.group.add(page);
    }
    for (const spot of source.spots) {
      if ((spot.zone ?? "town") !== zone || !spot.size[0]) continue;
      const { facing, size: [w, h] } = spot, [X, Y, Z] = place(spot);
      const k = new Kit();
      k.at(X, Y, Z, facing, () => {
        if (spot.stand) stand(k, w, h, groundY(X, Z) - Y, spot.kind === "billboard" && spot.size[0] > 5);
        if (puerto && spot.kind === "bus-back") {
          // A flat plate on the coach's curved back, held off the window by two rails.
          k.box("steel", 0, -h / 2, -0.005, w, h, 0.016, { tint: iron });
          k.box("steel", 0, -0.69, -0.02, w * 0.88, 0.05, 0.04, { tint: iron });
          k.box("steel", 0, 0.34, -0.04, w * 0.88, 0.05, 0.08, { tint: iron });
        } else if (spot.kind !== "wall") casework(k, spot);
      });
      const frame = k.build(n => n === "pane" ? glass : mats(n === "steel" && !look.surfaces.paint ? "plain" : n), 2048, 0, look.tier === "phone");
      const print = new Print(spot, loose);
      print.mesh.position.set(X, Y, Z);
      print.mesh.rotation.y = facing;
      print.mesh.translateZ(0.005);
      this.pages.set(spot.id, print.mesh);
      this.prints.push(print);
      frame.add(print.mesh);
      this.group.add(frame);
    }
    // Give loose props the light that falls on people standing at their feet.
    if (loose.field) {
      const at = loose.field.at;
      this.group.updateMatrixWorld();
      this.group.traverse(o => {
        if (!(o instanceof THREE.Mesh)) return;
        const g = o.geometry, p = g.getAttribute("position"), v = new THREE.Vector3();
        const uv = new THREE.BufferAttribute(new Float32Array(p.count * 2), 2);
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
          // Beyond the field at the cenote and the desert road, stay in the top tile.
          uv.setXY(i, THREE.MathUtils.clamp((v.x - at.x) * at.z, 0, 1),
            0.008 + 0.484 * THREE.MathUtils.clamp((v.z - at.y) * at.w, 0, 1));
        }
        g.setAttribute("uv1", uv);
      });
    }
    parent.add(this.group);
  }

  update() { for (const p of this.prints) p.update(this.source); }

  private last = "";
  private held = 0;
  private approach = 0;
  private eye = new THREE.Vector3();

  // As in the photo finder, let the learner see with their own eyes after they stand
  // still. Aim at the real face, including its small offset from the old street.
  focus(cam: THREE.PerspectiveCamera, speed: number, dt: number, fresh: boolean) {
    const id = this.source.reading();
    if (fresh || (id && id !== this.last)) {
      this.last = id ?? "";
      this.held = this.approach = 0;
    }
    const page = this.pages.get(this.last);
    if (!page) return false;
    this.held = id && speed < 0.12 ? this.held + dt : 0;
    const on = this.held > 0.4;
    const duration = this.source.reducedMotion() ? 0.13 : on ? 0.55 : 0.28;
    this.approach = THREE.MathUtils.clamp(this.approach + (on ? dt : -dt) / duration, 0, 1);
    if (!this.approach) { if (!id) this.last = ""; return false; }
    const k = THREE.MathUtils.smoothstep(this.approach, 0, 1);
    const { width, height } = page.geometry.parameters;
    // Wide murals need their full portrait allowance. On wide screens leave the two
    // posters with small glosses enough height even on a 720-line display.
    const spot = puerto ? this.source.spots.find(s => s.id === this.last) : undefined;
    const wide = cam.aspect >= 1;
    const across = wide ? 0.81 : Math.max(0.81, spot?.portraitWidth ?? 0);
    const tall = wide && spot?.desktopReading ? 0.71 : 0.62;
    const span = Math.max(width / (cam.aspect * across), height / tall);
    const reach = this.last === "station-bus-back" || this.last === "terminal-coach-back" ? 2 : Math.max(width, height) * 1.7;
    this.eye.set(0, 0, reach).applyQuaternion(page.quaternion).add(page.position);
    cam.position.lerp(this.eye, k);
    cam.quaternion.slerp(page.quaternion, k);
    cam.fov = THREE.MathUtils.lerp(cam.fov, THREE.MathUtils.radToDeg(2 * Math.atan(span / (2 * reach))), k);
    // The walking camera's cutout clears the leaves without cutting away the road below.
    const billboard = this.last === "main-street-billboard" || this.last === "desert-road-billboard";
    if (k > 0.5) {
      const clear = billboard || this.last.endsWith("-lightbox") || this.last === "town-hall-door";
      SEE.a.value.set(cam.position.x, cam.position.y, cam.position.z, clear ? Math.hypot(width, height) * 0.64 * k : 0);
      SEE.b.value.copy(page.position);
    }
    // Clear the glazed screen around the bus. In Puerto, both rooms have plants
    // before the print. Look right up to the cantina plaster and the library page.
    if (!billboard && (this.zone === "town" || puerto || this.last === "station-bus-back")) {
      const flush = puerto && (this.last === "pool-hall-wall" || this.last === "library-door");
      const clear = flush ? 0.0005 : this.zone !== "town" && puerto ? 0.12 : 0.8;
      cam.near = THREE.MathUtils.lerp(cam.near, reach - clear, k * k);
    }
    return k > 0.5;
  }

  dispose() {
    this.group.removeFromParent();
    for (const p of this.prints) p.dispose();
    this.light?.dispose();
    const seen = new Set<THREE.Material>();
    this.group.traverse(o => {
      if (o instanceof THREE.Mesh) { o.geometry.dispose(); seen.add(o.material); }
    });
    for (const m of seen) m.dispose();
  }
}
