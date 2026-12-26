// The town's changing sheets. Only the timber and iron belong to this look. The game keeps
// the canvas, including while it repaints it at midnight or after a picture has arrived.
import * as THREE from "three";
import type { AdBoard } from "../../ads/board";
import type { AdSpot } from "../../ads/spots";
import { BOARD } from "../../noticeboard/prop";
import { Kit, type RGB } from "../kit";
import { materials, paneMaterial, type Look } from "../materials";
import { fieldOf, type Field } from "../person";
import { POSTS } from "../west/where";
import { SEE } from "../see";
import { groundY } from "./ground";

// North of both the stalls and the path past them. Keep the west approach and reading distance.
const { x } = BOARD, z = BOARD.z - 5.3;
export const NOTICE = { ...BOARD, z, read: { ...BOARD.read, z } };

export interface BoardSource {
  notice: THREE.Texture;
  spots: readonly AdSpot[];
  reading(): string | undefined;
  reducedMotion(): boolean;
  ad(id: string): AdBoard["mesh"] | undefined;
}

const honey: RGB = [0.65, 0.37, 0.16], dark: RGB = [0.29, 0.13, 0.048], iron: RGB = [0.045, 0.054, 0.05];
const sides = [-1, 1];

// A little gable over the page. The visible tacks line up with the ones painted on the paper.
function noticeFrame(k: Kit, w: number, h: number, floor: number) {
  const top = h / 2 + 0.09;
  k.box("oak", 0, -h / 2, -0.07, w, h, 0.14, { tint: dark, bevel: 0.008 });
  for (const s of sides) {
    const post = s * (w / 2 + 0.057);
    k.box("oak", post, floor - 0.04, -0.06, 0.13, top - floor + 0.09, 0.18, { tint: honey, bevel: 0.009 });
    k.box("steel", post, floor - 0.01, -0.06, 0.15, 0.18, 0.2, { tint: iron, bevel: 0.008 });
    k.box("oak", 0, s * (h / 2 + 0.048) - 0.054, -0.05, w, 0.108, 0.16, { tint: honey, bevel: 0.009 });
    k.box("oak", 0, s * (h / 2 + 0.09) - 0.022, -0.045, w + 0.32, 0.044, 0.23, { tint: dark, bevel: 0.008 });
    for (const t of sides) {
      const y = t * (h / 2 + 0.043);
      k.tube("steel", [[post, y, 0.029], [post, y, 0.041]], 0.019, 6, { tint: iron });
    }
    const tx = s * w * (0.5 - 22 / 384), ty = h * (0.5 - 21 / 256);
    k.tube("steel", [[tx, ty, 0], [tx, ty, 0.015]], 0.018, 8, { tint: [0.88, 0.48, 0.12] });
    // Rows of overlapping cedar shingles, with a board under the eaves.
    const half = w / 2 + 0.24;
    k.box("oak", 0, top, -0.05 + s * 0.27, 2 * half, 0.062, 0.065, { tint: honey, bevel: 0.007 });
    k.rect("cedar", [-half * s, top + 0.025, -0.05 + s * 0.37], [2 * half * s, 0, 0], [0, 0.21, -s * 0.37]);
    k.rect("oak", [half * s, top + 0.024, -0.05 + s * 0.37], [-2 * half * s, 0, 0], [0, 0.21, -s * 0.37], { tint: dark });
    k.poly("oak", [s * (half - 0.018), top, -0.05], [0, 0, -s], [0, 1, 0],
      [[-0.355, 0], [0.355, 0], [0.355, 0.03], [0, 0.233], [-0.355, 0.03]], [], { tint: honey });
  }
  k.box("steel", 0, top + 0.211, -0.05, w + 0.5, 0.043, 0.078, { tint: iron, bevel: 0.008 });
}

// Grey at the feet from salt and road dust. A pair of braces across the back of the big sign.
function stand(k: Kit, w: number, h: number, floor: number, big: boolean) {
  const b = big ? 0.235 : 0.125, top = h / 2, span = w * 0.35;
  for (const s of sides) {
    const x = s * span;
    k.box("wood", x, floor - 0.11, -b, b, top - floor + 0.11, b, { tint: [0.76, 0.61, 0.42], bevel: 0.012 });
    k.box("steel", x, floor - 0.04, -b, b + 0.026, b * 1.65, b + 0.026, { tint: [0.16, 0.16, 0.15], bevel: 0.009 });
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
    k.box("oak", 0, top + 0.10, -0.06, w + 0.45, 0.085, 0.39, { tint: honey, bevel: 0.011 });
    k.box("steel", 0, top + 0.18, -0.06, w + 0.52, 0.038, 0.44, { tint: iron, bevel: 0.008 });
  }
}

function casework(k: Kit, spot: AdSpot) {
  const [w, h] = spot.size, big = spot.kind === "billboard", lit = spot.lightbox;
  const rail = big ? 0.095 : spot.kind === "bus-back" ? 0.032 : 0.052;
  const depth = lit ? 0.12 : big ? 0.105 : 0.063;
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
  if (!big) k.rect("pane", [-w / 2, -h / 2, 0.022], [w, 0, 0], [0, h, 0], { noCast: true });
  if (spot.stand) return;
  if (spot.id === "oak-stop") {
    // Brackets return to the uprights at x = −11.8 and −10, z = 45.35.
    for (const s of sides) for (const t of sides) {
      k.box("steel", s * 0.867 - 0.02, t * 0.65, -0.21, 0.115, 0.048, 0.36, { tint: iron });
    }
  } else if (spot.kind === "bus-back") {
    // The longer coach has its rear advertising panel on the inside, across the aisle.
    k.box("plain", -0.05, -1.49, -0.105, 2.5, 2.55, 0.1, { tint: [0.83, 0.76, 0.59] });
    k.box("plain", -0.05, -1.49, -0.05, 2.5, 0.52, 0.02, { tint: [0.06, 0.19, 0.13] });
    k.box("steel", 0, 0.98, 0.018, 1.56, 0.059, 0.113, { tint: iron });
    k.box("glow", 0, 0.96, 0.04, 1.42, 0.021, 0.074, { tint: [1.32, 1.17, 0.94], noCast: true });
  } else {
    // Stand-offs run through the window trim to the casing or wall behind it.
    const back = (offsets[spot.id]?.[2] ?? 0) + (spot.lightbox || spot.kind === "window" ? 0.37 : 0.26);
    for (const s of sides) for (const t of sides) {
      k.box("steel", s * w * 0.38, t * h * 0.36, -back / 2, 0.062, 0.074, back, { tint: iron });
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
const offsets: Record<string, [right: number, up: number, out: number]> = {
  "oak-stop": [0, -0.012, -0.32],
  "library-door": [0.37, 0.09, 0.09],
  "airport-lightbox": [0, 0.12, 0.37],
  "station-lightbox": [0.35, 0.10, 0.09],
  "town-hall-door": [0, 0, 0.105],
  "surf-school": [0, 0.23, 0],
  "hotel-lobby": [0, 0.05, 0.23],
  "cinema-entrance": [0, -0.245, 0.30],
};

// The cinema screen has a deep moulding at x = 5.31. It would split the poster
// in two, even at the limit of travel. Give the case the depth of a decal on that
// moulding while preserving its actual position, silhouette, UVs and lighting.
function overMoulding(frame: THREE.Object3D, x: number) {
  const materials = new Set<THREE.Material>();
  frame.traverse(o => { if (o instanceof THREE.Mesh) materials.add(o.material); });
  for (const m of materials) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + ":museum-case";
    m.onBeforeCompile = (sh, r) => {
      before.call(m, sh, r);
      sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
        float gap = ${x.toFixed(3)} - cameraPosition.x;
        if (gap > 0.25) {
          vec4 front = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.23 / gap), 1.0);
          gl_Position.z = front.z * gl_Position.w / front.w;
        }`);
    };
  }
}

class Print {
  private original?: AdBoard["mesh"];
  private fallback: THREE.Texture;
  readonly mesh: ReturnType<typeof sheet>;

  constructor(readonly spot: AdSpot, look: Look) {
    this.fallback = townPrint(spot);
    this.mesh = sheet(look, this.fallback, ...spot.size, spot.lightbox);
    // The field outside the station is almost black inside the coach. Pick up
    // the little strip lamp above its rear panel, including the ink colour.
    if (spot.kind === "bus-back") {
      this.mesh.material.emissive.setRGB(0.17, 0.15, 0.13);
      this.mesh.material.emissiveMap = this.fallback;
    }
    this.mesh.name = "real-ad:" + spot.id;
  }

  update(source: BoardSource) {
    const original = this.original ??= source.ad(this.spot.id);
    const next = (original?.visible && original.material.map) || this.fallback;
    const { material, geometry } = this.mesh;
    if (next === material.map) return;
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
  readonly posts: [number, number][] = [];
  private prints: Print[] = [];
  private pages = new Map<string, ReturnType<typeof sheet>>();
  private roomLight?: THREE.DataTexture;

  constructor(parent: THREE.Object3D, look: Look, private source: BoardSource, private readonly zone = "town", field?: Field | null) {
    const loose = { ...look, lightMap: null, open: true };
    if (field) {
      // A room has six bands of light. Use its above and below pair like the street field.
      const { data, width, height } = field.map.image as { data: Uint8Array; width: number; height: number };
      const n = width * height / 3 * 4;
      const map = this.roomLight = new THREE.DataTexture(data.subarray(n, n * 2), width, height / 3);
      map.minFilter = map.magFilter = THREE.LinearFilter;
      map.needsUpdate = true;
      loose.field = { map, at: field.at };
      loose.lightScale = fieldOf(field).uFieldK.value / Math.PI;
    }
    const mats = materials(loose);
    const glass = paneMaterial(loose, true);
    if (zone === "town") {
      const k = new Kit(), w = NOTICE.width, h = w * 2 / 3;
      const floor = groundY(x, z);
      k.at(x, floor + 1.63, z, NOTICE.rot, () => noticeFrame(k, w, h, -1.63));
      this.group.add(k.build(mats));
      const page = sheet(loose, source.notice, w, h);
      page.position.set(x - 0.005, floor + 1.63, z);
      page.rotation.y = NOTICE.rot;
      page.name = "real-noticeboard";
      this.pages.set("noticeboard", page);
      this.group.add(page);
      this.block(x, z, NOTICE.rot, w);
    }
    for (const spot of source.spots) {
      if ((spot.zone ?? "town") !== zone || spot.kind === "plane" || spot.kind === "radio" || spot.kind === "truck") continue;
      const { facing, position: [a, b, c], size: [w, h] } = spot;
      const [u, v, d] = offsets[spot.id] ?? [0, 0, 0];
      const X = a + u * Math.cos(facing) + d * Math.sin(facing), Y = b + v, Z = c - u * Math.sin(facing) + d * Math.cos(facing);
      const k = new Kit();
      k.at(X, Y, Z, facing, () => {
        if (spot.stand) stand(k, w, h, groundY(X, Z) - Y, spot.kind === "billboard");
        casework(k, spot);
      });
      const frame = k.build(n => n === "pane" ? glass : mats(n === "steel" && !look.surfaces.paint ? "plain" : n), 2048, 0, look.tier === "phone");
      const print = new Print(spot, loose);
      print.mesh.position.set(X, Y, Z);
      print.mesh.rotation.y = facing;
      print.mesh.translateZ(0.005);
      this.pages.set(spot.id, print.mesh);
      this.prints.push(print);
      frame.add(print.mesh);
      if (spot.id === "cinema-entrance") overMoulding(frame, X);
      this.group.add(frame);
      if (spot.stand) this.block(X, Z, facing, w);
    }
    parent.add(this.group);
    POSTS.push(...this.posts);
  }

  // The same round obstacles as the town's other loose posts (about.ts).
  private block(x: number, z: number, yaw: number, width: number) {
    const count = Math.ceil(width / 0.32);
    for (let i = 0; i <= count; i++) {
      const u = width * (i / count - 0.5);
      this.posts.push([x + u * Math.cos(yaw), z - u * Math.sin(yaw)]);
    }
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
    const span = Math.max(width / (cam.aspect * 0.81), height / 0.62);
    const reach = this.last === "station-bus-back" ? 2 : Math.max(width, height) * 1.7;
    this.eye.set(0, 0, reach).applyQuaternion(page.quaternion).add(page.position);
    cam.position.lerp(this.eye, k);
    cam.quaternion.slerp(page.quaternion, k);
    cam.fov = THREE.MathUtils.lerp(cam.fov, THREE.MathUtils.radToDeg(2 * Math.atan(span / (2 * reach))), k);
    // The same line-of-sight cutout as the walking camera, widened to cover the
    // print. This clears autumn leaves without cutting away the road below them.
    const billboard = this.last === "main-street-billboard";
    if (k > 0.5) {
      const clear = billboard || this.last.endsWith("-lightbox") || this.last === "town-hall-door";
      SEE.a.value.set(cam.position.x, cam.position.y, cam.position.z, clear ? Math.hypot(width, height) * 0.64 * k : 0);
      SEE.b.value.copy(page.position);
    }
    // Clear the porch posts outside and the glazed screen around the bus.
    // In the other rooms retain the normal lens so the furniture stays whole.
    if ((this.zone === "town" && !billboard) || this.last === "station-bus-back") {
      cam.near = THREE.MathUtils.lerp(cam.near, reach - 0.8, k * k);
    }
    return k > 0.5;
  }

  dispose() {
    this.group.removeFromParent();
    for (const p of this.posts) {
      const i = POSTS.indexOf(p);
      if (i >= 0) POSTS.splice(i, 1);
    }
    for (const p of this.prints) p.dispose();
    this.roomLight?.dispose();
    const seen = new Set<THREE.Material>();
    this.group.traverse(o => {
      if (o instanceof THREE.Mesh) { o.geometry.dispose(); seen.add(o.material); }
    });
    for (const m of seen) m.dispose();
  }
}
