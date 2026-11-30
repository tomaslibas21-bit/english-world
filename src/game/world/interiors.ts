// Interiors: dollhouse-style rooms (back and side walls, a low front wall) seen from the entrance.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { STATION_PHONE } from "./stationPhone";
import { STATION_BUS } from "./layout";
import { ROAD_EDITION } from "../../content/road";
import { cafeBatch, pastryGlass, pastryParts, pastryTray, placePastry } from "./cafePastries";
import { Merger, mat, boxGeo, cylGeo, textTexture, rand, Colliders, roundRect, colourMerge } from "./util";
import { townHallDeskCard } from "./townHallPrint";
import { STYLED } from "../style";
import { carParts } from "./car";
import { THEME } from "./theme";
import { CINEMA_SEAT, CINEMA_TITLE } from "../cinema/program";
import { GYM_MAT, GYM_STAGE } from "./gym";
import { DINING, DINING_SEATS, DINNER_PROPS } from "../gofish/framing";
import { leafShape } from "./maple";
import { floorMaterial, floorColor } from "./styled";
import { makeCue, TableView, TABLE_X, TABLE_Z, TINA_HOME } from "../billiards/table";
import { addCabinets } from "../arcade/props";
import { rack } from "../billiards/rules";
import { Ledges } from "../ledges";
import { LIBRARY_ENABLED } from "../../content/library";
import { furnishLibrary, mountLibraryCovers, LIBRARY_VIEW, LIBRARY_STOPS } from "./libraryRoom";
import { radioConfig } from "../../radio/songs";
import { addKaraokeBooth } from "../karaoke/stage";
import { KARAOKE_UI } from "../../content/karaokeCopy";
import { finishLivingSofa, finishPracticeCover } from "./townFinishes";

export const CINEMA_SCREEN_FRAME = { x: 5.79, y: 1.88, z: -3, w: 0.10, h: 2.05, d: 3.55 };

/** `ax/az`: where the player stands to talk (the walk to them, the guidance trail and the situation picker all end
 *  there), when that is not simply in front of the person: across a table, or across a counter, 0.6 m in front of it
 *  (without one, the walk to a clerk goes round the end of the counter to them).
 *  `seat`: the height of the seat top for someone sitting (0.5 m when not given). */
export interface NpcSpot { npc: string; x: number; z: number; rot: number; sit?: boolean; seat?: number; ax?: number; az?: number }
export interface Interior {
  id: string;
  group: THREE.Group;
  colliders: Colliders;
  ledges?: Ledges;
  w: number; d: number;
  exit: { x: number; z: number };
  spawn: { x: number; z: number; rot: number };
  npcs: NpcSpot[];
  /** optional named spots for scripted moves */
  spots?: Record<string, { x: number; z: number }>;
  warm?: boolean;
  camera?: import("../camera").InteriorView;
  /** Attach visit-owned art after the zone transition, and release it on departure. */
  onEnter?(group: THREE.Group): () => void;
  /** small idle animations (Wi-Fi the dog breathing at Sproutly), called every frame while the player is inside */
  update?(t: number, dt: number): void;
  wild?: {
    fog: THREE.FogExp2 | THREE.Fog; background: string;
    /** The light on the people there: the sky's and the ground's colours and their strength; the sun's. */
    hemi: [string, string, number]; sun: [string, number];
    /** What keeps the camera inside (camera.ts `space`). */
    space: { free(a: THREE.Vector3, b: THREE.Vector3): number; inside(p: THREE.Vector3): boolean; overSolid(x: number, z: number): boolean };
    floor(x: number, z: number): number;
    walkable(x: number, z: number, r?: number): boolean;
    bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
    /** Its ways out (the first is the room's own `exit`): from how near each is offered, and within what walking on
     *  into it (towards `dir`) goes out. Where each comes up in the town is the game's to say. */
    exits: readonly { id: string; x: number; z: number; reach: number; push: number; dir: readonly [number, number] }[];
    /** The dry spawn for each entrance. */
    spawns: Record<string, { x: number; z: number; rot: number }>;
    /** The follow camera's lean and distance there (a roof worth seeing: lower and nearer than in the town). */
    camera?: { pitch: number; dist: number };
    /** Every frame while someone is there (`at`: where they are; `h`: the picture's height in pixels). */
    frame?(t: number, dt: number, cam: THREE.PerspectiveCamera, at: THREE.Vector3, h: number): void;
  };
}

type Builder = (ctx: Ctx) => void;
interface Ctx { M: Merger; col: Colliders; g: THREE.Group; w: number; d: number; r: () => number; anim: ((t: number, dt: number) => void)[] }

const WALL_H = 4.2;

/** What lies in front of a room's open front wall, where the camera looks past the floor: a doorstep, a pavement with
 *  its kerb, and a strip of street with a dashed line (one mesh). */
function outside(w: number, d: number, tightBounds: boolean) {
  const z0 = d / 2 + 0.3, W = w + 24;
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [
    [new THREE.BoxGeometry(2.6, 0.08, 0.9).translate(0, 0.0, z0 + 0.45), "#a59f95"], // the doorstep
    [new THREE.PlaneGeometry(W, 4.2).rotateX(-Math.PI / 2).translate(0, -0.04, z0 + 2.1), "#d6d0c3"], // pavement
    [new THREE.BoxGeometry(W, 0.16, 0.3).translate(0, -0.04, z0 + 4.3), "#bdb6a8"], // kerb
    [new THREE.PlaneGeometry(W, 14).rotateX(-Math.PI / 2).translate(0, -0.12, z0 + 11.4), "#5b6067"], // street
  ];
  for (let x = -W / 2 + 1; x < W / 2; x += 4.5) parts.push([new THREE.PlaneGeometry(2.5, 0.16).rotateX(-Math.PI / 2).translate(x + 1.25, -0.1, z0 + 9), "#f2c84b"]);
  // the pavement's slabs
  for (let x = -W / 2; x <= W / 2; x += 1.6) parts.push([new THREE.PlaneGeometry(0.04, 4.2).rotateX(-Math.PI / 2).translate(x, -0.035, z0 + 2.1), "#c5bfb2"]);
  const m = new THREE.Mesh(colourMerge(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.receiveShadow = true;
  m.name = "outside";
  if (tightBounds) {
    // A sphere around the wide, flat street reaches well inside the room.
    m.geometry.computeBoundingBox();
    const local = m.geometry.boundingBox!, world = new THREE.Box3();
    m.intersectsFrustum = (frustum) => frustum.intersectsBox(world.copy(local).applyMatrix4(m.matrixWorld));
  }
  return m;
}

let shadeMat: THREE.MeshBasicMaterial | null = null;
/** A soft darkening of the floor along the back and side walls (where light reaches less), so a room's floor
 *  meets its walls instead of looking pasted on. One mesh; the gradient is made from numbers. */
function wallShade(w: number, d: number) {
  if (!shadeMat) {
    const H = 32, px = new Uint8Array(H * 4);
    for (let i = 0; i < H; i++) { const v = i / (H - 1); px[i * 4 + 3] = Math.round(255 * v * v); }
    const tex = new THREE.DataTexture(px, 1, H, THREE.RGBAFormat);
    tex.magFilter = tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    shadeMat = new THREE.MeshBasicMaterial({ map: tex, color: "#2a2018", transparent: true, opacity: 0.32, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  }
  const D = 0.9, y = 0.005;
  const strips = [
    new THREE.PlaneGeometry(w, D).rotateX(-Math.PI / 2).translate(0, y, -d / 2 + D / 2),
    new THREE.PlaneGeometry(d, D).rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(-w / 2 + D / 2, y, 0),
    new THREE.PlaneGeometry(d, D).rotateX(-Math.PI / 2).rotateY(-Math.PI / 2).translate(w / 2 - D / 2, y, 0),
  ];
  const m = new THREE.Mesh(mergeGeometries(strips, false)!, shadeMat);
  m.name = "wall-shade";
  m.renderOrder = 1;
  return m;
}

function patternedFloor(w: number, d: number, floor: string, kind: "wood" | "tile" | "carpet" | "stone") {
  // floor with pattern texture
  const fc = document.createElement("canvas");
  fc.width = 512; fc.height = 512;
  const x = fc.getContext("2d")!;
  x.fillStyle = STYLED ? floorColor(floor) : floor; x.fillRect(0, 0, 512, 512);
  if (kind === "wood") {
    for (let i = 0; i < 16; i++) {
      x.fillStyle = i % 2 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
      x.fillRect(0, i * 32, 512, 32);
      x.fillStyle = "rgba(0,0,0,0.12)"; x.fillRect(0, i * 32, 512, 1.5);
      for (let k = 0; k < 3; k++) x.fillRect(((i * 137 + k * 181) % 512), i * 32, 1.5, 32);
    }
  } else if (kind === "tile") {
    for (let i = 0; i < 8; i++) for (let k = 0; k < 8; k++) {
      x.fillStyle = (i + k) % 2 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.06)";
      x.fillRect(i * 64, k * 64, 64, 64);
      x.strokeStyle = "rgba(0,0,0,0.12)"; x.strokeRect(i * 64, k * 64, 64, 64);
    }
  } else if (kind === "carpet") {
    for (let i = 0; i < 400; i++) { x.fillStyle = "rgba(255,255,255,0.03)"; x.fillRect(Math.random() * 512, Math.random() * 512, 3, 3); }
  } else {
    for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { x.strokeStyle = "rgba(0,0,0,0.1)"; x.strokeRect(i * 86, k * 86, 86, 86); }
  }
  const ft = new THREE.CanvasTexture(fc);
  ft.colorSpace = THREE.SRGBColorSpace;
  ft.wrapS = ft.wrapT = THREE.RepeatWrapping;
  ft.repeat.set(w / 4, d / 4);
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), STYLED ? floorMaterial(ft, kind) : new THREE.MeshLambertMaterial({ map: ft }));
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  return floorMesh;
}

function room(id: string, w: number, d: number, floor: string, wall: string, build: Builder, npcs: NpcSpot[], opts: { floorKind?: "wood" | "tile" | "carpet" | "stone" | "planks"; accent?: string; warm?: boolean; entryZ?: number } = {}): Interior {
  const g = new THREE.Group();
  g.name = "interior-" + id;
  const M = new Merger();
  const col = new Colliders();
  const r = rand(id.length * 97 + w);
  if (opts.floorKind !== "planks") g.add(patternedFloor(w, d, floor, opts.floorKind ?? "wood"));
  // walls: back (north), sides, low front with a gap for the door
  const wm = mat(wall);
  const base = mat(opts.accent ?? "#8a6a4a");
  M.add("wall", wm, boxGeo(w, WALL_H, 0.3, 0, WALL_H / 2, -d / 2 - 0.15), false);
  M.add("wall", wm, boxGeo(0.3, WALL_H, d, -w / 2 - 0.15, WALL_H / 2, 0), false);
  M.add("wall", wm, boxGeo(0.3, WALL_H, d, w / 2 + 0.15, WALL_H / 2, 0), false);
  // Inset the board ends from the room wall faces at the corners.
  M.add("baseboard", base, boxGeo(w - 0.008, 0.3, 0.34, 0, 0.15, -d / 2 - 0.1), false);
  M.add("baseboard", base, boxGeo(0.34, 0.3, d - 0.008, -w / 2 - 0.1, 0.15, 0), false);
  M.add("baseboard", base, boxGeo(0.34, 0.3, d - 0.008, w / 2 + 0.1, 0.15, 0), false);
  const gap = 2.4;
  M.add("front", wm, boxGeo(w / 2 - gap / 2, 0.9, 0.3, -(w / 4 + gap / 4), 0.45, d / 2 + 0.15), false);
  M.add("front", wm, boxGeo(w / 2 - gap / 2, 0.9, 0.3, (w / 4 + gap / 4), 0.45, d / 2 + 0.15), false);
  if (id === "library") {
    const capWidth = (w + 0.592 - gap) / 2;
    for (const side of [-1, 1]) M.add("front-top", base,
      boxGeo(capWidth, 0.12, 0.4, side * (gap / 2 + capWidth / 2), 0.95, d / 2 + 0.15), false);
  } else M.add("front-top", base, boxGeo(w + 0.592, 0.12, 0.4, 0, 0.95, d / 2 + 0.15), false);
  col.addBox(0, -d / 2 - 0.3, w + 2, 0.6, "edge");
  col.addBox(-w / 2 - 0.3, 0, 0.6, d + 2, "edge");
  col.addBox(w / 2 + 0.3, 0, 0.6, d + 2, "edge");
  col.addBox(-(w / 4 + gap / 4), d / 2 + 0.3, w / 2 - gap / 2, 0.6, "edge");
  col.addBox((w / 4 + gap / 4), d / 2 + 0.3, w / 2 - gap / 2, 0.6, "edge");
  col.addBox(0, d / 2 + 1.4, gap + 2, 0.6, "edge"); // beyond the exit mat
  // exit mat
  M.add("exit-mat", mat("#b5452f"), boxGeo(2.2, 0.03, 1.2, 0, 0.015, d / 2 - 0.4), false);
  g.add(outside(w, d, id === "airport" || id === "station"));
  if (opts.floorKind !== "planks") g.add(wallShade(w, d));
  const anim: Ctx["anim"] = [];
  build({ M, col, g, w, d, r, anim });
  M.build(g, { name: "room-solid" });
  const update = anim.length ? (t: number, dt: number) => { for (const f of anim) f(t, dt); } : undefined;
  // someone the edition has stand elsewhere in the room (theme.ts `roomSpots`: a conversation's other speaker within
  // its picture) stands there
  const moved = THEME.roomSpots[id];
  if (moved) npcs = npcs.map((n) => moved[n.npc] ? { ...n, ...moved[n.npc] } : n);
  const ledges = Ledges.build(g, col);
  return { id, group: g, colliders: col, ledges, w, d, exit: { x: 0, z: d / 2 - 0.2 }, spawn: { x: 0, z: opts.entryZ ?? d / 2 - 1.6, rot: Math.PI }, npcs, warm: opts.warm, update };
}

// ---------------------------------------------------------------------------
// Props

function recordHandSurface(c: Ctx, x: number, z: number, w: number, d: number, top: number) {
  (c.g.userData.handSurfaces ??= []).push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top });
}

function counter(c: Ctx, x: number, z: number, w: number, d: number, color: string, top = "#f2efe8") {
  recordHandSurface(c, x, z, w + 0.12, d + 0.12, 1.08);
  c.M.add("counter-" + color, mat(color), boxGeo(w, 1.0, d, x, 0.5, z));
  c.M.add("counter-top-" + top, mat(top), boxGeo(w + 0.12, 0.08, d + 0.12, x, 1.04, z));
  c.col.addBox(x, z, w, d, "counter");
}
function sunnyCupCounter(c: Ctx) {
  recordHandSurface(c, -2, -3.2, 7.12, 1.22, 1.08);
  const x = -2, z = -3.2, w = 7, d = 1.1;
  const body = boxGeo(w, 1.0, d, x, 0.5, z);
  const slab = boxGeo(w + 0.12, 0.08, d + 0.12, x, 1.04, z);
  // The floor and slab cover the body's -Y and +Y faces. The boards replace the slab's +Y face.
  const bodyIndices = body.index!.array, slabIndices = slab.index!.array;
  body.setIndex([...bodyIndices.slice(0, 12), ...bodyIndices.slice(24)]);
  slab.setIndex([...slabIndices.slice(0, 12), ...slabIndices.slice(18)]);
  body.clearGroups();
  slab.clearGroups();
  c.M.add("counter-body", mat("#78503d"), body);
  c.M.add("counter-slab", mat("#aa7954"), slab);

  slab.computeBoundingBox();
  const { min, max } = slab.boundingBox!;
  const edges = [min.z, z - 0.21, z + 0.21, max.z];
  const colors = ["#d4ae83", "#c9a078", "#d9b68d"];
  colors.forEach((color, i) => {
    const board = new THREE.BufferGeometry();
    board.setAttribute("position", new THREE.Float32BufferAttribute([
      min.x, max.y, edges[i], min.x, max.y, edges[i + 1],
      max.x, max.y, edges[i + 1], max.x, max.y, edges[i],
    ], 3));
    board.setIndex([0, 1, 2, 0, 2, 3]);
    c.M.add("counter-top-" + color, mat(color), board);
  });
  c.col.addBox(x, z, w, d);
}
type ShelfFinish = {
  stock: (row: number, index: number, height: number) => [THREE.BufferGeometry, string, [THREE.BufferGeometry, string]?];
  nose?: string;
};

function shelf(c: Ctx, x: number, z: number, w: number, h: number, color: string, goods: string[], rot = 0, depth = 0.5, finish?: ShelfFinish) {
  c.M.add("shelf-" + color, mat(color), boxGeo(w, h, depth, 0, h / 2, 0, 0).rotateY(rot).translate(x, 0, z));
  const rows = Math.max(1, Math.floor(h / 0.55));
  for (let i = 1; i <= rows; i++) {
    const y = i * (h / (rows + 0.3));
    if (finish?.nose) {
      c.M.addVisual("shelf-nose", mat(finish.nose), new THREE.PlaneGeometry(w, 0.077)
        .translate(0, y - 0.155, depth / 2 + 0.004).rotateY(rot).translate(x, 0, z), false);
    }
    for (let k = 0; k < Math.floor(w / 0.32); k++) {
      const gcol = goods[(k + i) % goods.length];
      const gh = 0.2 + c.r() * 0.18;
      const px = -w / 2 + 0.2 + k * 0.32, pz = depth / 2 - 0.05;
      const [pack, packColor, trim] = finish ? finish.stock(i, k, gh) : [boxGeo(0.24, gh, 0.26, px, y + gh / 2 - 0.12, pz), gcol] as const;
      if (finish) pack.translate(px, y - 0.12, pz);
      c.M.add("goods-" + packColor, mat(packColor), pack.rotateY(rot).translate(x, 0, z), false);
      if (trim) c.M.addVisual("goods-trim", mat(trim[1]), trim[0].translate(px, y - 0.12, pz).rotateY(rot).translate(x, 0, z), false);
    }
  }
  const cw = Math.abs(Math.cos(rot)) * w + Math.abs(Math.sin(rot)) * depth, cd = Math.abs(Math.sin(rot)) * w + Math.abs(Math.cos(rot)) * depth;
  c.col.addBox(x, z, cw, cd);
}

/** A planar outline in XY, or the same outline extruded around z = 0. */
function profile(points: readonly (readonly [number, number])[], depth = 0) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  shape.closePath();
  return depth
    ? new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2)
    : new THREE.ShapeGeometry(shape);
}

/** A box with selected surfaces, in Three.js order: east, west, top, bottom, front, back. */
function boxFaces(w: number, h: number, d: number, faces: readonly number[]) {
  const box = new THREE.BoxGeometry(w, h, d);
  const index = box.index!.array;
  box.setIndex(faces.flatMap(face => Array.from(index.slice(face * 6, (face + 1) * 6))));
  box.clearGroups();
  return box;
}

/** A carton or bag with a folded top, built with the same surface count as a box. */
function foldedPack(w: number, h: number, taper: number, inset: number, depth = 0.26) {
  const g = new THREE.BoxGeometry(w, h, depth);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    if (pos.getY(i) < 0) continue;
    pos.setX(i, pos.getX(i) * taper);
    if (pos.getZ(i) > 0) pos.setZ(i, pos.getZ(i) - inset);
  }
  const pack = g.toNonIndexed().translate(0, h / 2, 0);
  pack.computeVertexNormals();
  return pack;
}
/** A table with chairs around it. `from`: the direction of the first chair from the table (radians from +x towards
 *  +z; the default π/2 puts it on the south side, the others follow evenly around). */
function table(c: Ctx, x: number, z: number, opts: { round?: boolean; cloth?: string; topGeometry?: THREE.BufferGeometry; chairs?: number; w?: number; d?: number; chairColor?: string; openBack?: boolean; from?: number; seats?: readonly { x: number; z: number; rot: number }[] } = {}) {
  const top = opts.cloth ?? "#e8dccb";
  const slab = opts.topGeometry ?? (opts.round ? cylGeo(0.6, 0.6, 0.06, x, 0.76, z, 16)
    : boxGeo(opts.w ?? 1.4, 0.06, opts.d ?? 0.9, x, 0.76, z));
  slab.computeBoundingBox();
  const bounds = slab.boundingBox!;
  recordHandSurface(c, (bounds.min.x + bounds.max.x) / 2, (bounds.min.z + bounds.max.z) / 2,
    bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z, bounds.max.y);
  c.M.add("table-" + top, mat(top), slab);
  c.M.add("table-leg", mat("#5a4636"), cylGeo(0.06, 0.08, 0.74, x, 0.37, z, 6));
  const n = opts.seats?.length ?? opts.chairs ?? 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (opts.from ?? Math.PI / 2);
    const seat = opts.seats?.[i];
    const cx = seat?.x ?? x + Math.cos(a) * 0.95, cz = seat?.z ?? z + Math.sin(a) * 0.95;
    const back = seat ? seat.rot + Math.PI : -a + Math.PI / 2;
    const cc = opts.chairColor ?? "#6b4a3a";
    c.M.add("chair-" + cc, mat(cc), boxGeo(0.45, 0.08, 0.45, cx, 0.46, cz));
    const solidBack = boxGeo(0.45, 0.55, 0.08, 0, 0.72, 0.2).rotateY(back).translate(cx, 0, cz);
    if (opts.openBack) {
      const edge = 0.225, inner = edge - 0.065, bottom = 0.445, backTop = 0.995, rail = backTop - 0.11;
      const frame = profile([[-edge, bottom], [-inner, bottom], [-inner, rail], [inner, rail],
        [inner, bottom], [edge, bottom], [edge, backTop], [-edge, backTop]], 0.08);
      // Draw the opening in walnut while keeping the original chair back in the ledge sampler.
      c.M.replaceVisual("chair-" + cc, mat(cc), frame.translate(0, 0, 0.2).rotateY(back).translate(cx, 0, cz), solidBack);
    } else c.M.add("chair-" + cc, mat(cc), solidBack);
    for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) c.M.add("chair-leg", mat("#3b2a20"), boxGeo(0.05, 0.44, 0.05, cx + lx, 0.22, cz + lz), false);
    c.col.addCircle(cx, cz, 0.28);
  }
  // nobody walks through a table (a long one blocks end to end) or its chairs
  if (opts.round) c.col.addCircle(x, z, 0.75);
  else c.col.addBox(x, z, opts.w ?? 1.4, opts.d ?? 0.9);
}
function plant(c: Ctx, x: number, z: number, s = 1) {
  c.M.add("pot", mat("#b86b4b"), cylGeo(0.28 * s, 0.22 * s, 0.5 * s, x, 0.25 * s, z, 10));
  c.M.add("leaves", mat("#4c8c3c", { flat: true }), new THREE.IcosahedronGeometry(0.5 * s, 0).translate(x, 0.85 * s, z));
  c.M.add("leaves", mat("#5fa24b", { flat: true }), new THREE.IcosahedronGeometry(0.35 * s, 0).translate(x + 0.15, 1.2 * s, z - 0.1));
  c.col.addCircle(x, z, 0.35 * s);
}
/** How much further off its wall a panel stands than its caller says (m). */
const PANEL_OFF = 0.01;
function wallPanel(c: Ctx, tex: THREE.Texture, x: number, y: number, z: number, w: number, h: number, rotY = 0) {
  // (a board's rounded corners are cut out, not drawn black; and it stands a centimetre further off what it hangs on
  // than asked, PANEL_OFF, so it never shares a plane with a band, a frame or a tile face there: the two flickered in
  // turn as the camera moved, src/dev/zfightAudit.ts)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false, alphaTest: 0.5 }));
  m.position.set(x + Math.sin(rotY) * PANEL_OFF, y, z + Math.cos(rotY) * PANEL_OFF); m.rotation.y = rotY;
  c.g.add(m);
  return m;
}
function windowBack(c: Ctx, x: number, w: number, h = 2, y = 2.2, sky = "#bfe3f7") {
  c.M.add("win-" + sky, mat(sky, { emissive: "#4d7a90" }), boxGeo(w, h - 0.008, 0.05, x, y, -c.d / 2 + 0.02), false);
  c.M.add("win-frame", mat("#ffffff"), boxGeo(w + 0.2, 0.12, 0.12, x, y - h / 2, -c.d / 2 + 0.064), false);
  c.M.add("win-frame", mat("#ffffff"), boxGeo(0.1, h, 0.1, x, y, -c.d / 2 + 0.06), false);
}
function lamp(c: Ctx, x: number, z: number, y = 3.6) {
  c.M.add("lamp-cord", mat("#333"), cylGeo(0.01, 0.01, WALL_H - y, x, y + (WALL_H - y) / 2, z, 4), false);
  c.M.add("lamp-shade", mat("#f2c14e", { emissive: "#8a6a20" }), new THREE.ConeGeometry(0.3, 0.3, 12, 1, true).translate(x, y, z), false);
}
function rug(c: Ctx, x: number, z: number, w: number, d: number, color: string) {
  c.M.add("rug-" + color, mat(color), boxGeo(w, 0.02, d, x, 0.012, z), false, true);
}
const CHALK_LEFT = 56, CHALK_RIGHT = 968, CHALK_FIRST_ROW = 158, CHALK_FRAME = 14;
const CHALK_INK = "#fff3dc", WALNUT_RAIL = "#65432f", WALNUT_HIGHLIGHT = "#956b4b";

function chalkFace(x: CanvasRenderingContext2D, height: number, background: string, railTop = height - CHALK_FRAME, railHeight = CHALK_FRAME) {
  x.save();
  roundRect(x, 0, 0, 1024, height, 28);
  x.clip();
  const wood = x.createLinearGradient(0, 0, 1024, height);
  wood.addColorStop(0, "#8b6145");
  wood.addColorStop(0.55, WALNUT_RAIL);
  wood.addColorStop(1, "#493024");
  x.fillStyle = wood; x.fillRect(0, 0, 1024, height);
  x.save();
  roundRect(x, CHALK_FRAME, CHALK_FRAME, 1024 - 2 * CHALK_FRAME, height - 2 * CHALK_FRAME, 14);
  x.clip();
  x.fillStyle = background; x.fillRect(CHALK_FRAME, CHALK_FRAME, 1024 - 2 * CHALK_FRAME, height - 2 * CHALK_FRAME);

  const dust = x.createRadialGradient(400, height * 0.42, 20, 400, height * 0.42, 650);
  dust.addColorStop(0, "rgba(235, 225, 192, .05)");
  dust.addColorStop(1, "rgba(235, 225, 192, 0)");
  x.fillStyle = dust; x.fillRect(CHALK_FRAME, CHALK_FRAME, 1024 - 2 * CHALK_FRAME, height - 2 * CHALK_FRAME);
  for (const [left, top] of [[27, height * 0.31], [940, height * 0.53]]) {
    const bottom = top + height * 0.25;
    const wipe = x.createLinearGradient(left + 10, top, left + 57, bottom);
    wipe.addColorStop(0, "rgba(235, 225, 192, 0)");
    wipe.addColorStop(0.46, "rgba(235, 225, 192, .04)");
    wipe.addColorStop(1, "rgba(235, 225, 192, 0)");
    x.fillStyle = wipe;
    x.beginPath();
    x.moveTo(left + 12, top);
    x.bezierCurveTo(left + 2, top + 38, left + 12, bottom - 26, left + 6, bottom);
    x.quadraticCurveTo(left + 46, bottom + 14, left + 57, bottom - 11);
    x.bezierCurveTo(left + 46, bottom - 48, left + 63, top + 29, left + 47, top + 6);
    x.closePath();
    x.fill();
  }
  const grain = rand(173);
  x.fillStyle = CHALK_INK;
  for (let i = 0; i < 420; i++) {
    x.globalAlpha = 0.03 + grain() * 0.06;
    x.fillRect(18 + grain() * 986, 18 + grain() * (height - 36), 1 + grain(), 1);
  }
  x.globalAlpha = 1;
  roundRect(x, CHALK_FRAME, CHALK_FRAME, 1024 - 2 * CHALK_FRAME, height - 2 * CHALK_FRAME, 14);
  x.strokeStyle = "rgba(11, 9, 8, .5)"; x.lineWidth = 4; x.stroke();
  x.restore();
  x.fillStyle = WALNUT_RAIL;
  x.fillRect(0, railTop, 1024, railHeight);
  x.fillStyle = WALNUT_HIGHLIGHT;
  x.fillRect(CHALK_FRAME, railTop, 1024 - 2 * CHALK_FRAME, 8);
  x.restore();
}

function chalkHeading(x: CanvasRenderingContext2D, title: string, color: string, cafe = false) {
  const y = 90, sketchLeft = CHALK_RIGHT - 56;
  x.save();
  x.fillStyle = x.strokeStyle = color;
  x.textAlign = "left";
  x.letterSpacing = "0.5px";
  let size = 76;
  const measure = () => {
    x.font = `italic 600 ${size}px "EB Garamond", Georgia, serif`;
    return x.measureText(title);
  };
  let bounds = measure();
  const titleWidth = () => Math.max(bounds.width, bounds.actualBoundingBoxRight ?? 0);
  const titleLimit = Math.min(900, sketchLeft - CHALK_LEFT - 14);
  while (titleWidth() + 1 > titleLimit && size > 1) {
    size--;
    bounds = measure();
  }

  // Mask the flecks from the stroke pass only, then fill the glyphs intact.
  x.save();
  const flecks = rand(91);
  const top = y - (bounds.actualBoundingBoxAscent ?? size);
  const bottom = y + (bounds.actualBoundingBoxDescent ?? 0);
  x.beginPath();
  x.rect(0, 0, 1024, CHALK_FIRST_ROW);
  for (let i = 0; i < titleWidth(); i += 12) {
    x.rect(Math.floor(CHALK_LEFT + i + 9 * flecks()), Math.floor(top + (bottom - top) * flecks()), 1, 1);
  }
  x.clip("evenodd");
  x.lineWidth = 1.5; x.lineJoin = "round";
  x.strokeText(title, CHALK_LEFT, y);
  x.restore();
  x.fillText(title, CHALK_LEFT, y);
  x.restore();

  x.save();
  x.strokeStyle = color; x.lineCap = "round"; x.lineJoin = "round"; x.lineWidth = 4;
  x.translate(sketchLeft, 38);
  x.beginPath();
  if (cafe) {
    x.moveTo(2, 28); x.lineTo(38, 28);
    x.quadraticCurveTo(36, 53, 20, 53); x.quadraticCurveTo(4, 53, 2, 28);
    x.closePath();
    x.moveTo(38, 30); x.bezierCurveTo(60, 23, 60, 47, 34, 44);
    x.moveTo(19, 19); x.bezierCurveTo(31, 10, 12, 8, 24, 2);
  } else {
    x.moveTo(2, 53); x.quadraticCurveTo(26, 36, 38, 12);
    x.moveTo(25, 33); x.quadraticCurveTo(4, 32, 5, 15); x.quadraticCurveTo(22, 16, 25, 33);
    x.moveTo(34, 19); x.quadraticCurveTo(33, 3, 53, 2); x.quadraticCurveTo(52, 16, 34, 19);
    x.moveTo(15, 42); x.quadraticCurveTo(29, 28, 48, 36); x.quadraticCurveTo(33, 48, 15, 42);
  }
  x.stroke();
  x.restore();
}

function chalkMenuRow(x: CanvasRenderingContext2D, line: string, y: number, size: number, priceInk = CHALK_INK) {
  const [name, price] = line.split("|");
  x.font = `800 ${size}px Nunito, Arial`;
  const priceStart = CHALK_RIGHT - x.measureText(price).width;
  x.font = `700 ${size}px Nunito, Arial`;
  x.textAlign = "left"; x.fillStyle = CHALK_INK;
  const nameLimit = priceStart - CHALK_LEFT - 28;
  const nameWidth = Math.min(x.measureText(name).width, nameLimit);
  const firstDot = CHALK_LEFT + nameWidth + 15, lastDot = priceStart - 15;
  if (lastDot - firstDot >= 3 * 13) {
    x.save();
    x.globalAlpha = 0.22;
    x.beginPath();
    for (let dot = firstDot; dot <= lastDot; dot += 13) {
      x.moveTo(dot + 1, y - 6);
      x.arc(dot, y - 6, 1, 0, 2 * Math.PI);
    }
    x.fill();
    x.restore();
  }
  x.fillText(name, CHALK_LEFT, y, nameLimit);
  x.font = `800 ${size}px Nunito, Arial`;
  x.textAlign = "right"; x.fillStyle = priceInk; x.fillText(price, CHALK_RIGHT, y);
}

function chalkLettering(texture: THREE.CanvasTexture, title: string, lines: string[], draw: (x: CanvasRenderingContext2D) => void) {
  const paint = () => {
    draw(texture.image.getContext("2d")!);
    texture.needsUpdate = true;
  };
  const fonts = document.fonts;
  if (!fonts) {
    paint();
    return;
  }
  const menuText = lines.join(" ");
  void Promise.all([
    fonts.load('italic 600 76px "EB Garamond"', title),
    fonts.load("700 50px Nunito", menuText),
    fonts.load("800 50px Nunito", menuText),
  ].map((loading) => loading.catch(() => []))).then(() => fonts.ready).then(paint);
}

function menuBoard(lines: string[], title: string, colors = { bg: "#293a34", accent: "#ffd166" }) {
  const rows = lines.length;
  const H = Math.max(640, 150 + rows * 50);
  const cv = document.createElement("canvas"); cv.width = 1024; cv.height = H;
  chalkFace(cv.getContext("2d")!, H, colors.bg);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  (t as any).aspect = 1024 / H;
  chalkLettering(t, title, lines, (x) => {
    chalkHeading(x, title, colors.accent);
    const step = (H - CHALK_FRAME - 28 - CHALK_FIRST_ROW) / Math.max(1, rows - 1);
    const size = Math.min(50, 0.8 * step);
    lines.forEach((line, i) => chalkMenuRow(x, line, CHALK_FIRST_ROW + i * step, size, colors.accent));
  });
  return t;
}

type CafeBoard = "drinks" | "food";

function cafeMenu(c: Ctx, kind: CafeBoard, title: string, lines: string[], cx: number, w: number, h: number, bottomLift = 0) {
  const H = Math.max(640, 150 + lines.length * 50);
  const paintedHeight = H * (1 - bottomLift / h);
  const railTop = H * (1 - (0.20 + bottomLift) / h), railHeight = H * 0.12 / h;
  const texture = canvasTex(1024, H, (x) => chalkFace(x, paintedHeight, "#233440", railTop, railHeight));
  chalkLettering(texture, title, lines, (x) => {
    chalkHeading(x, title, "#edc66f", true);
    const rows = kind === "drinks" ? lines.slice(1) : lines;
    const step = (railTop - 28 - CHALK_FIRST_ROW) / Math.max(1, rows.length - 1);
    const size = Math.min(50, 0.8 * step);
    if (kind === "drinks") {
      x.font = "700 22px Nunito, Arial";
      x.textAlign = "right"; x.fillStyle = CHALK_INK;
      x.fillText(lines[0].split("|")[0], CHALK_RIGHT, 118);
    }
    rows.forEach((line, i) => chalkMenuRow(x, line, CHALK_FIRST_ROW + i * step, size));
  });
  const board = wallPanel(c, texture, cx, 2.75, -c.d / 2 + 0.2, w, h);
  const position = board.geometry.getAttribute("position"), uv = board.geometry.getAttribute("uv");
  for (let i = 0; i < position.count; i++) {
    if (position.getY(i) >= 0) continue;
    position.setY(i, position.getY(i) + bottomLift);
    uv.setY(i, bottomLift / h);
  }
}
function painting(seed: number, w = 256, h = 200) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const x = cv.getContext("2d")!;
  const r = rand(seed);
  const pal = [["#1b2a49", "#f4d35e", "#ee964b", "#0d3b66"], ["#f6bd60", "#84a59d", "#f28482", "#f5cac3"], ["#2b2d42", "#8d99ae", "#ef233c", "#edf2f4"], ["#606c38", "#283618", "#dda15e", "#fefae0"]][seed % 4];
  x.fillStyle = pal[0]; x.fillRect(0, 0, w, h);
  if (seed % 3 === 0) { // night sky with stars (The Colors of the Night)
    for (let i = 0; i < 40; i++) { x.fillStyle = pal[1]; x.beginPath(); x.arc(r() * w, r() * h * 0.7, r() * 3 + 1, 0, 7); x.fill(); }
    x.fillStyle = pal[2]; x.beginPath(); x.arc(w * 0.75, h * 0.25, 22, 0, 7); x.fill();
    x.fillStyle = pal[3]; x.fillRect(0, h * 0.75, w, h * 0.25);
  } else if (seed % 3 === 1) { // landscape
    x.fillStyle = pal[1]; x.fillRect(0, h * 0.55, w, h * 0.45);
    x.fillStyle = pal[2]; x.beginPath(); x.moveTo(0, h * 0.6); x.quadraticCurveTo(w * 0.3, h * 0.2, w * 0.6, h * 0.6); x.fill();
    x.fillStyle = pal[3]; x.beginPath(); x.arc(w * 0.2, h * 0.25, 18, 0, 7); x.fill();
  } else { // abstract / "a blue square"
    for (let i = 0; i < 6; i++) { x.fillStyle = pal[i % 4]; x.fillRect(r() * w * 0.7, r() * h * 0.7, 30 + r() * 80, 30 + r() * 80); }
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function framedArt(c: Ctx, seed: number, x: number, y: number, z: number, w: number, h: number, rotY = 0) {
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.08), mat("#c9a227"));
  frame.position.set(x, y, z); frame.rotation.y = rotY;
  c.g.add(frame);
  const art = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: painting(seed) }));
  art.position.set(x + Math.sin(rotY) * 0.05, y, z + Math.cos(rotY) * 0.05); art.rotation.y = rotY;
  c.g.add(art);
}
function sofa(c: Ctx, x: number, z: number, color: string, rot = 0, len = 2.2) {
  c.M.add("sofa-" + color, mat(color), boxGeo(len, 0.45, 0.9, 0, 0.35, 0).rotateY(rot).translate(x, 0, z));
  c.M.add("sofa-" + color, mat(color), boxGeo(len, 0.6, 0.25, 0, 0.8, -0.35).rotateY(rot).translate(x, 0, z));
  for (const s of [-1, 1]) c.M.add("sofa-" + color, mat(color), boxGeo(0.25, 0.55, 0.9, s * (len / 2 - 0.1), 0.55, 0).rotateY(rot).translate(x, 0, z));
  c.col.addBox(x, z, Math.abs(Math.cos(rot)) * len + Math.abs(Math.sin(rot)) * 0.9, Math.abs(Math.sin(rot)) * len + Math.abs(Math.cos(rot)) * 0.9);
}
function desk(c: Ctx, x: number, z: number, rot = 0) {
  c.M.add("desk", mat("#e9e4da"), boxGeo(1.6, 0.06, 0.8, 0, 0.75, 0).rotateY(rot).translate(x, 0, z));
  for (const s of [-0.7, 0.7]) c.M.add("desk-leg", mat("#7a7a7a"), boxGeo(0.06, 0.74, 0.7, s, 0.37, 0).rotateY(rot).translate(x, 0, z));
  c.M.add("monitor", mat("#1d1d1d"), boxGeo(0.7, 0.45, 0.05, 0, 1.08, -0.2).rotateY(rot).translate(x, 0, z));
  c.M.add("screen", mat("#7fb3d5", { emissive: "#2c4f66" }), boxGeo(0.64, 0.38, 0.02, 0, 1.08, -0.17).rotateY(rot).translate(x, 0, z), false);
  c.M.add("chair-office", mat("#2d3a4a"), boxGeo(0.5, 0.1, 0.5, 0, 0.5, 0.65).rotateY(rot).translate(x, 0, z));
  c.M.add("chair-office", mat("#2d3a4a"), boxGeo(0.5, 0.6, 0.08, 0, 0.85, 0.9).rotateY(rot).translate(x, 0, z));
  c.col.addBox(x, z, Math.abs(Math.cos(rot)) * 1.6 + Math.abs(Math.sin(rot)) * 0.8, Math.abs(Math.sin(rot)) * 1.6 + Math.abs(Math.cos(rot)) * 0.8, "counter");
  c.col.addCircle(x + Math.sin(rot) * 0.75, z + Math.cos(rot) * 0.75, 0.3);
}
function sign(c: Ctx, text: string, x: number, y: number, z: number, w: number, bg: string, fg: string, rotY = 0) {
  return wallPanel(c, textTexture(text, { bg, fg, w: 512, h: 128 }), x, y, z, w, w / 4, rotY);
}
/** A canvas drawn by `draw` as a texture. */
function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function rentalCarPoster(wagon: boolean) {
  const paint = wagon ? "#52799a" : "#c75a48";
  return canvasTex(256, 256, (ctx) => {
    const polygon = (points: [number, number][], color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    };
    ctx.fillStyle = "#eee6d6"; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = paint; ctx.lineWidth = 2; ctx.strokeRect(13, 13, 230, 230);
    ctx.fillStyle = "#d3c5ae"; ctx.fillRect(29, 174, 198, 9);
    const rear = wagon ? 52 : 69, roof = wagon ? 91 : 100, belt = wagon ? 129 : 135;
    polygon([[rear - 14, belt], [rear + 3, roof + 5], [143, roof], [176, belt + 2],
      [216, 142], [224, 153], [218, 170], [36, 170], [31, 157], [35, belt + 5]], paint);
    polygon([[rear + 8, roof + 13], [wagon ? 91 : 111, roof + 11], [wagon ? 98 : 116, belt],
      [rear - 2, belt]], "#adc4cb");
    polygon([[wagon ? 99 : 119, roof + 11], [140, roof + 9], [163, belt], [wagon ? 106 : 124, belt]], "#adc4cb");
    polygon([[34, 155], [222, 155], [218, 170], [36, 170]], wagon ? "#415c73" : "#a94736");
    ctx.fillStyle = "#f5e5b8"; ctx.fillRect(207, 146, 11, 6);
    ctx.fillStyle = "#ede4cf"; ctx.fillRect(214, 163, 10, 6); ctx.fillRect(31, 163, 12, 6);
    for (const centre of [71, 184]) {
      for (const [r, color] of [[18, "#293039"], [8, "#a6afb5"]] as const) {
        polygon(Array.from({ length: 8 }, (_, i) => {
          const a = (i + 0.5) * Math.PI / 4;
          return [centre + r * Math.cos(a), 167 + r * Math.sin(a)];
        }), color);
      }
    }
  });
}
/** The eye chart in the exam room. */
function eyeChart() {
  return canvasTex(256, 384, (x) => {
    x.fillStyle = "#ffffff"; x.fillRect(0, 0, 256, 384);
    x.strokeStyle = "#c9d3d8"; x.lineWidth = 8; x.strokeRect(4, 4, 248, 376);
    x.fillStyle = "#1d1d1d"; x.textAlign = "center"; x.textBaseline = "middle";
    ["E", "F P", "T O Z", "L P E D", "P E C F D", "E D F C Z P", "F E L O P Z D"].forEach((row, i) => {
      x.font = `800 ${Math.round(86 * Math.pow(0.7, i))}px Arial`;
      x.fillText(row, 128, 58 + [0, 78, 138, 184, 222, 254, 282][i]);
    });
    x.fillStyle = "#c62828"; x.fillRect(30, 350, 196, 4);
  });
}
/** A poster of the lungs ("Take a deep breath"). */
function lungsPoster() {
  return canvasTex(256, 320, (x) => {
    x.fillStyle = "#e3f2f7"; x.fillRect(0, 0, 256, 320);
    x.fillStyle = "#3a86b0"; x.font = "800 30px Nunito, Arial"; x.textAlign = "center"; x.fillText("Take a deep", 128, 40); x.fillText("breath!", 128, 74);
    x.fillStyle = "#9fb8c2"; x.fillRect(120, 96, 16, 70);
    x.strokeStyle = "#9fb8c2"; x.lineWidth = 12; x.lineCap = "round";
    x.beginPath(); x.moveTo(128, 162); x.lineTo(96, 190); x.moveTo(128, 162); x.lineTo(160, 190); x.stroke();
    x.fillStyle = "#e58a97"; x.strokeStyle = "#b8586a"; x.lineWidth = 5;
    for (const s of [-1, 1]) {
      x.beginPath(); x.ellipse(128 + s * 52, 212, 42, 76, s * -0.12, 0, Math.PI * 2); x.fill(); x.stroke();
    }
  });
}
/** Sara on the meeting-room screen, muted ("Sara, you're on mute!"). */
function videoCall() {
  return canvasTex(512, 288, (x) => {
    x.fillStyle = "#1f2530"; x.fillRect(0, 0, 512, 288);
    x.fillStyle = "#3b4a5e"; roundRect(x, 14, 14, 484, 260, 18); x.fill();
    x.fillStyle = "#c24f6a"; x.beginPath(); x.ellipse(256, 300, 120, 96, 0, 0, Math.PI * 2); x.fill(); // shoulders
    x.fillStyle = "#1f1a17";
    for (const [cx, cy, r] of [[256, 92, 62], [206, 118, 34], [306, 118, 34], [218, 76, 30], [294, 76, 30]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = "#a0694a"; x.beginPath(); x.ellipse(256, 132, 50, 60, 0, 0, Math.PI * 2); x.fill(); // face
    x.fillStyle = "#1f1a17"; for (const s of [-1, 1]) { x.beginPath(); x.arc(256 + s * 18, 128, 6, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = "#1f1a17"; x.lineWidth = 4; x.beginPath(); x.arc(256, 150, 16, 0.25, Math.PI - 0.25); x.stroke();
    x.fillStyle = "rgba(0,0,0,0.55)"; roundRect(x, 26, 222, 156, 40, 12); x.fill();
    x.fillStyle = "#ffffff"; x.font = "800 26px Nunito, Arial"; x.textAlign = "left"; x.textBaseline = "middle"; x.fillText("Sara", 74, 243);
    x.fillStyle = "#e5484d"; x.beginPath(); x.arc(50, 242, 15, 0, Math.PI * 2); x.fill(); // muted
    x.strokeStyle = "#ffffff"; x.lineWidth = 3;
    x.beginPath(); x.moveTo(50, 234); x.lineTo(50, 246); x.moveTo(44, 244); x.quadraticCurveTo(50, 253, 56, 244); x.moveTo(41, 233); x.lineTo(59, 251); x.stroke();
  });
}
/** A padded chair seat and back (for people sitting at a table: `rot` is the way they face). */
function seat(c: Ctx, x: number, z: number, rot: number, color: string) {
  c.M.add("chair-office", mat(color), boxGeo(0.5, 0.08, 0.5, 0, 0.44, 0).rotateY(rot).translate(x, 0, z));
  c.M.add("chair-office", mat(color), boxGeo(0.5, 0.62, 0.08, 0, 0.8, -0.28).rotateY(rot).translate(x, 0, z));
  c.col.addCircle(x, z, 0.28);
}

// ---------------------------------------------------------------------------
// Small things: everything in a room's `smalls` is merged into one vertex-coloured mesh (one draw call for all of them)

type Smalls = { add(g: THREE.BufferGeometry, color: THREE.ColorRepresentation): void; done(): void };
let smallsMat: THREE.MeshLambertMaterial | null = null;
function smalls(c: Ctx): Smalls {
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  return {
    add: (g, color) => { parts.push([g, color]); },
    done: () => {
      if (!parts.length) return;
      const m = new THREE.Mesh(colourMerge(parts), (smallsMat ??= new THREE.MeshLambertMaterial({ vertexColors: true })));
      m.castShadow = m.receiveShadow = true;
      c.g.add(m);
    },
  };
}
/** Open-front public telephone on the south wall of Union Station. The dark receiver
 * hangs beside the upright so its silhouette reads from the doorway as well as the bench lane. */
function stationPhone(c: Ctx, S: Smalls) {
  const { x, z } = STATION_PHONE;
  const enamel = "#702638", brass = "#b8995f", metal = "#b4babb", receiver = "#232329", paper = "#fff0cc";
  const box = (w: number, h: number, d: number, dx: number, y: number, dz: number, color: string) =>
    S.add(new THREE.BoxGeometry(w, h, d).translate(x + dx, y, z + dz), color);
  box(0.88, 0.016, 0.64, 0, 0.01, STATION_PHONE.markZ - z, "#a18667");
  box(0.82, 0.012, 0.58, 0, 0.024, STATION_PHONE.markZ - z, enamel);
  box(0.42, 2.36, 0.18, 0.10, 1.18, 0.31, enamel);
  box(1.25, 0.10, 0.68, 0, 2.38, -0.04, enamel);
  box(1.26, 0.025, 0.69, 0, 2.36, -0.04, brass);
  for (const side of [-1, 1]) box(0.065, 0.22, 0.68, side * 0.59, 2.23, -0.04, enamel);
  box(1.16, 0.07, 0.75, 0, 1.00, -0.02, metal);
  box(1.16, 0.035, 0.035, 0, 0.98, -0.39, brass);
  box(0.45, 0.76, 0.27, 0.08, 1.58, 0.13, metal);
  box(0.27, 0.14, 0.025, 0.08, 1.78, -0.016, paper);
  for (let row = 0; row < 3; row++) for (let col = -1; col <= 1; col++)
    box(0.043, 0.043, 0.02, 0.08 + col * 0.069, 1.60 - row * 0.068, -0.02, receiver);

  // Earpiece, handle and mouthpiece form a C in the plane of the south wall.
  box(0.12, 0.48, 0.18, -0.48, 1.58, 0.25, receiver);
  for (const y of [1.32, 1.84]) box(0.27, 0.14, 0.23, -0.405, y, 0.25, receiver);
  box(0.34, 0.06, 0.13, -0.20, 1.75, 0.22, metal);
  const tube = (points: number[][], radius: number, color: string) => {
    const curve = new THREE.CatmullRomCurve3(points.map(([dx, y, dz]) => new THREE.Vector3(x + dx, y, z + dz)));
    S.add(new THREE.TubeGeometry(curve, 8, radius, 5, false), color);
  };
  tube([[-0.48, 1.26, 0.25], [-0.53, 0.87, 0.39], [-0.33, 0.73, 0.41], [-0.09, 1.22, 0.22]], 0.032, receiver);
  box(0.48, 0.075, 0.38, 0.19, 1.074, -0.18, paper);
  box(0.045, 0.080, 0.38, -0.037, 1.074, -0.18, enamel);
  tube([[0.41, 1.09, -0.16], [0.56, 1.06, -0.23], [0.52, 1.05, 0.10], [0.27, 1.18, 0.18]], 0.012, metal);
  c.col.addBox(x, z, 1.25, 0.92);

  // Enamel station sign. Both faces carry the paint right-reading from their own side.
  for (const dx of [-0.38, 0.38]) box(0.065, 0.24, 0.065, dx, 2.52, -dx * 0.36, brass);
  const texture = canvasTex(256, 128, (ctx) => {
    ctx.fillStyle = "#51202d"; ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = brass; ctx.lineWidth = 3; ctx.strokeRect(3, 3, 250, 122);
    ctx.fillStyle = paper;
    ctx.beginPath(); ctx.moveTo(38, 52);
    ctx.bezierCurveTo(44, 28, 78, 12, 128, 12);
    ctx.bezierCurveTo(178, 12, 212, 28, 218, 52);
    ctx.lineTo(218, 67); ctx.quadraticCurveTo(218, 74, 210, 73);
    ctx.lineTo(177, 67); ctx.quadraticCurveTo(172, 66, 172, 60); ctx.lineTo(172, 46);
    ctx.bezierCurveTo(151, 36, 105, 36, 84, 46);
    ctx.lineTo(84, 60); ctx.quadraticCurveTo(84, 66, 79, 67);
    ctx.lineTo(46, 73); ctx.quadraticCurveTo(38, 74, 38, 67); ctx.closePath(); ctx.fill();
    ctx.textAlign = "center"; ctx.font = "bold 37px Georgia, serif";
    ctx.fillText("Public Phone", 128, 111);
  });
  const face = new THREE.PlaneGeometry(1.82, 0.94);
  const faces = mergeGeometries([face, face.clone().rotateY(Math.PI)])!;
  const sign = new THREE.Mesh(faces, new THREE.MeshBasicMaterial({ map: texture, toneMapped: false }));
  sign.rotation.order = "YXZ"; sign.rotation.set(-0.12, 0.35, 0);
  sign.position.set(x, 3.04, z); sign.name = "public-phone-sign";
  c.g.add(sign);
}

function ticketWell(S: Smalls, x: number, y: number, z: number) {
  // The pressed tray slopes from the lip down to a flat bed just above the sill.
  const tray = new THREE.PlaneGeometry(1, 1, 3, 3);
  const points = tray.getAttribute("position");
  const across = [-0.19, -0.171, 0.171, 0.19], along = [-0.11, -0.09, 0.09, 0.11];
  for (let row = 0; row < 4; row++) for (let col = 0; col < 4; col++) {
    const rim = col === 0 || col === 3 || row === 0 || row === 3;
    points.setXYZ(row * 4 + col, across[col], rim ? 0.019 : 0.004, along[row]);
  }
  tray.computeVertexNormals();
  S.add(tray.translate(x, y, z), "#526267");

  // One outward ticket and its return coupon. The learner's half rests in the tray.
  // The raised crease leads to the punched end on Walter's side of the sill, visible above the phone panel.
  const width = 0.224, nearLength = 0.252, farLength = 0.376;
  const nearPitch = 0.28, farPitch = -0.20;
  const front = z + 0.073, base = y + 0.008;
  S.add(new THREE.PlaneGeometry(width + 0.012, 0.435).rotateX(-Math.PI / 2)
    .translate(x + 0.009, y + 0.001, z - 0.328), "#673034");
  S.add(new THREE.PlaneGeometry(width, nearLength).translate(0, nearLength / 2, 0)
    .rotateX(nearPitch - Math.PI / 2).translate(x, base, front), "#ead1a5");
  const creaseY = base + nearLength * Math.sin(nearPitch), creaseZ = front - nearLength * Math.cos(nearPitch);
  const onCoupon = (g: THREE.BufferGeometry) => g.rotateX(farPitch - Math.PI / 2).translate(x, creaseY, creaseZ);
  const paper = new THREE.Shape();
  paper.moveTo(-width / 2, 0); paper.lineTo(width / 2, 0); paper.lineTo(width / 2, farLength); paper.lineTo(-width / 2, farLength);
  paper.closePath();
  const punch = new THREE.Path();
  punch.absarc(0.082, farLength - 0.032, 0.016, 0, Math.PI * 2, true);
  paper.holes.push(punch);
  S.add(onCoupon(new THREE.ShapeGeometry(paper, 4)), "#f2deb5");
  S.add(onCoupon(new THREE.PlaneGeometry(0.118, 0.017).translate(-0.025, 0.31, 0.001)), "#826c50");
  // The learner sees the near leaf first. Broad conductor's marks read at conversational distance.
  const onTicket = (g: THREE.BufferGeometry) => g.rotateX(nearPitch - Math.PI / 2).translate(x, base, front);
  for (const [length, along] of [[0.144, 0.15], [0.09, 0.185]]) {
    S.add(onTicket(new THREE.PlaneGeometry(length, 0.014).translate(-0.08 + length / 2, along, 0.002)), "#795a47");
  }
  S.add(onTicket(new THREE.PlaneGeometry(0.021, 0.20).translate(0.084, 0.126, 0.002)), "#985750");
}
/** A till on a counter top at height y, its screen towards the cashier (north). */
function till(S: Smalls, x: number, y: number, z: number, finished = false) {
  S.add(boxGeo(0.44, 0.1, 0.36, x, y + 0.05, z), "#3a3d42");
  S.add(boxGeo(0.36, 0.26, 0.04, x, y + 0.26, z - 0.1), finished ? "#3a3d42" : "#2b2f33");
  if (finished) {
    S.add(boxFaces(0.1, 0.06, 0.08, [0, 1, 4, 5]).translate(x, y + 0.12, z - 0.1), "#3a3d42");
    S.add(new THREE.PlaneGeometry(0.328, 0.225).translate(x, y + 0.26, z - 0.079), "#2b2f33");
  }
  S.add(boxGeo(0.3, 0.2, 0.01, x, y + 0.27, z - 0.125), "#7fb3d5");
}
/** A shop mannequin on its stand: trousers or a skirt, a top, a head. */
function mannequin(c: Ctx, S: Smalls, x: number, z: number, top: string, bottom: string) {
  S.add(cylGeo(0.22, 0.24, 0.04, x, 0.02, z, 14), "#3a3d42");
  S.add(cylGeo(0.025, 0.025, 0.7, x, 0.38, z, 6), "#3a3d42");
  S.add(cylGeo(0.16, 0.17, 0.32, x, 0.86, z, 14), bottom);
  S.add(new THREE.CapsuleGeometry(0.19, 0.34, 4, 12).scale(1, 1, 0.7).translate(x, 1.32, z), top);
  S.add(cylGeo(0.05, 0.05, 0.1, x, 1.66, z, 8), "#ece6dc");
  S.add(new THREE.SphereGeometry(0.12, 12, 8).translate(x, 1.82, z), "#ece6dc");
  c.col.addCircle(x, z, 0.3);
}
/** A low table with piles of folded clothes. */
function foldedTable(c: Ctx, S: Smalls, x: number, z: number, colors: string[]) {
  S.add(boxGeo(1.4, 0.06, 0.7, x, 0.74, z), "#f4f1ea");
  for (const [lx, lz] of [[-0.62, -0.28], [0.62, -0.28], [-0.62, 0.28], [0.62, 0.28]]) S.add(boxGeo(0.05, 0.72, 0.05, x + lx, 0.36, z + lz), "#c9b79c");
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2 + (i % 2) * 2; k++) S.add(boxGeo(0.34, 0.045, 0.26, x - 0.42 + i * 0.42, 0.795 + k * 0.047, z), colors[(i * 2 + k) % colors.length]);
  c.col.addBox(x, z, 1.4, 0.7);
}
/** A low table with a couple of magazines, and its legs. */
function coffeeTable(c: Ctx, S: Smalls, x: number, z: number, wood = "#9c6b43") {
  S.add(boxGeo(1.0, 0.05, 0.55, x, 0.42, z), wood);
  for (const [lx, lz] of [[-0.44, -0.22], [0.44, -0.22], [-0.44, 0.22], [0.44, 0.22]]) S.add(boxGeo(0.05, 0.4, 0.05, x + lx, 0.2, z + lz), wood);
  S.add(boxGeo(0.22, 0.012, 0.3, x - 0.22, 0.45, z, 0.3), "#e76f51");
  S.add(boxGeo(0.22, 0.012, 0.3, x + 0.15, 0.452, z - 0.04, -0.2), "#457b9d");
  c.col.addBox(x, z, 1.0, 0.55);
}
/** A water cooler with its blue bottle and a stack of paper cups. */
function waterCooler(c: Ctx, S: Smalls, x: number, z: number) {
  S.add(boxGeo(0.36, 1.0, 0.36, x, 0.5, z), "#f4f6f8");
  S.add(cylGeo(0.15, 0.15, 0.42, x, 1.22, z, 12), "#9fd3ec");
  S.add(boxGeo(0.06, 0.06, 0.05, x, 0.8, z + 0.2), "#4a90c2");
  S.add(cylGeo(0.035, 0.03, 0.2, x + 0.24, 0.9, z, 8), "#ffffff");
  c.col.addCircle(x, z, 0.3);
}
/** A pole with hooks and a coat hanging on it. */
function coatRack(c: Ctx, S: Smalls, x: number, z: number) {
  S.add(cylGeo(0.2, 0.22, 0.04, x, 0.02, z, 12), "#3a3d42");
  S.add(cylGeo(0.025, 0.025, 1.75, x, 0.9, z, 6), "#3a3d42");
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2; S.add(boxGeo(0.18, 0.02, 0.02, 0, 0, 0).translate(0.09, 0, 0).rotateY(a).translate(x, 1.72, z), "#3a3d42"); }
  S.add(new THREE.CapsuleGeometry(0.13, 0.55, 3, 8).scale(1, 1, 0.6).translate(x + 0.12, 1.25, z), "#8a5a3c");
  c.col.addCircle(x, z, 0.25);
}
/** Maple Harbor on a poster: the streets, the park, the harbour and a pin on the car rental. */
function townMap() {
  return canvasTex(384, 256, (x) => {
    x.fillStyle = "#d9ead0"; x.fillRect(0, 0, 384, 256);
    x.fillStyle = "#7fb069"; x.fillRect(240, 40, 90, 70);
    x.fillStyle = "#6cc3dc"; x.fillRect(0, 0, 384, 36);
    x.strokeStyle = "#9aa3ab"; x.lineWidth = 10;
    for (const y of [60, 120, 190]) { x.beginPath(); x.moveTo(0, y); x.lineTo(384, y); x.stroke(); }
    for (const v of [60, 190, 320]) { x.beginPath(); x.moveTo(v, 36); x.lineTo(v, 256); x.stroke(); }
    x.fillStyle = "#e45b4f"; x.beginPath(); x.arc(290, 132, 11, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#2f3a40"; x.font = "800 24px Nunito, Arial"; x.textAlign = "left"; x.fillText("Maple Harbor", 14, 240);
    x.strokeStyle = "#1f8a70"; x.lineWidth = 8; x.strokeRect(4, 4, 376, 248);
  });
}
/** The office whiteboard: this quarter's goals as bars, and sticky notes. */
function officeBoard() {
  return canvasTex(384, 224, (x) => {
    x.fillStyle = "#fbfcfd"; x.fillRect(0, 0, 384, 224);
    x.strokeStyle = "#9aa5ad"; x.lineWidth = 8; x.strokeRect(4, 4, 376, 216);
    x.fillStyle = "#34495e"; x.font = "800 26px Nunito, Arial"; x.textAlign = "left"; x.fillText("Q4 Goals", 22, 40);
    [[0.55, "#4a90c2"], [0.8, "#2e8b57"], [0.4, "#e8743b"], [0.68, "#8e6bb0"]].forEach(([h, c], i) => { x.fillStyle = c as string; x.fillRect(30 + i * 52, 196 - (h as number) * 130, 34, (h as number) * 130); });
    x.strokeStyle = "#34495e"; x.lineWidth = 3; x.beginPath(); x.moveTo(24, 198); x.lineTo(240, 198); x.stroke();
    ["#ffd166", "#f7a7b8", "#9fe0c4", "#ffd166"].forEach((c, i) => { x.fillStyle = c; x.fillRect(262 + (i % 2) * 54, 54 + Math.floor(i / 2) * 64, 46, 46); });
  });
}
/** A five-pointed star lying flat (a seal in the floor, a badge on a rug), its top point to the north. */
function floorStar(r: number, x: number, y: number, z: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.42 : r;
    if (i) s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2).translate(x, y, z);
}
/** A rug with a border, flat on the floor, in the smalls (no draw call of its own). */
function rugS(S: Smalls, x: number, z: number, w: number, d: number, color: string, border: string, b = 0.14) {
  S.add(boxGeo(w, 0.016, d, x, 0.008, z), border);
  S.add(boxGeo(w - 2 * b, 0.02, d - 2 * b, x, 0.01, z), color);
}
/** A chair (seat, back, four legs) in the smalls; `rot` is the way someone sitting on it faces (0: south). */
function chairS(S: Smalls, x: number, z: number, rot: number, color: string, legs = "#3a3d42") {
  const P = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z);
  S.add(P(boxGeo(0.48, 0.07, 0.46, 0, 0.45, 0)), color);
  S.add(P(boxGeo(0.48, 0.5, 0.06, 0, 0.75, -0.21)), color);
  for (const [lx, lz] of [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]]) S.add(P(boxGeo(0.04, 0.42, 0.04, lx, 0.21, lz)), legs);
}
/** A bench of wooden slats on metal legs, with its back; `rot` is the way people sitting on it face (0: south). */
function benchS(c: Ctx, S: Smalls, x: number, z: number, rot: number, len: number, wood = "#9c6b43", metal = "#3a3d42") {
  const P = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z);
  for (let i = 0; i < 3; i++) S.add(P(boxGeo(len, 0.05, 0.14, 0, 0.46, -0.17 + i * 0.17)), wood);
  for (let i = 0; i < 2; i++) S.add(P(boxGeo(len, 0.12, 0.04, 0, 0.66 + i * 0.18, -0.27)), wood);
  for (const s of [-1, 1]) {
    S.add(P(boxGeo(0.06, 0.44, 0.46, s * (len / 2 - 0.2), 0.22, 0)), metal);
    S.add(P(boxGeo(0.05, 0.5, 0.05, s * (len / 2 - 0.2), 0.7, -0.27)), metal);
  }
  c.col.addBox(x, z, Math.abs(Math.cos(rot)) * len + Math.abs(Math.sin(rot)) * 0.6, Math.abs(Math.sin(rot)) * len + Math.abs(Math.cos(rot)) * 0.6);
}
/** A row of `n` airport seats on a steel beam; `rot` is the way people sitting on it face (0: south). */
function seatRowS(c: Ctx, S: Smalls, x: number, z: number, rot: number, n: number, color = "#2b5d8a") {
  const P = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z), len = n * 0.56;
  S.add(P(boxGeo(len, 0.06, 0.08, 0, 0.32, 0)), "#8a939b");
  for (const s of [-1, 1]) S.add(P(boxGeo(0.06, 0.32, 0.5, s * (len / 2 - 0.3), 0.16, 0)), "#8a939b");
  for (let i = 0; i < n; i++) {
    const u = (i - (n - 1) / 2) * 0.56;
    S.add(P(boxGeo(0.5, 0.07, 0.48, u, 0.42, 0.02)), color);
    S.add(P(boxGeo(0.5, 0.5, 0.06, u, 0.7, -0.22)), color);
  }
  for (let i = 0; i <= n; i++) S.add(P(boxGeo(0.04, 0.05, 0.4, (i - n / 2) * 0.56, 0.6, 0.02)), "#8a939b");
  c.col.addBox(x, z, Math.abs(Math.cos(rot)) * len + Math.abs(Math.sin(rot)) * 0.6, Math.abs(Math.sin(rot)) * len + Math.abs(Math.cos(rot)) * 0.6);
}
/** A queue barrier: two posts and the belt between them, along z from z0 to z1 (at x), or along x (`alongX`: from x0
 *  to x1 at z = `x`'s place). */
function stanchionS(c: Ctx, S: Smalls, x: number, z0: number, z1: number, belt = "#1d3f73") {
  for (const z of [z0, z1]) { S.add(cylGeo(0.035, 0.035, 0.95, x, 0.475, z, 8), "#c9cfd4"); S.add(cylGeo(0.16, 0.17, 0.04, x, 0.02, z, 12), "#8a939b"); }
  S.add(boxGeo(0.03, 0.07, Math.abs(z1 - z0), x, 0.88, (z0 + z1) / 2), belt);
  c.col.addBox(x, (z0 + z1) / 2, 0.14, Math.abs(z1 - z0) + 0.2);
}
/** A luggage cart (its handle towards -z before turning), with bags piled on it. */
function cartS(S: Smalls, x: number, z: number, rot: number, bags: string[] = []) {
  const P = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z);
  S.add(P(boxGeo(0.6, 0.05, 0.9, 0, 0.22, 0)), "#aab2ba");
  S.add(P(boxGeo(0.6, 0.5, 0.04, 0, 0.5, -0.43)), "#aab2ba");
  for (const s of [-1, 1]) S.add(P(boxGeo(0.03, 0.75, 0.03, s * 0.28, 0.6, -0.47)), "#8a939b");
  S.add(P(boxGeo(0.62, 0.045, 0.045, 0, 0.97, -0.5)), "#e05a47");
  for (const [wx, wz] of [[-0.25, -0.35], [0.25, -0.35], [0, 0.38]]) S.add(P(cylGeo(0.07, 0.07, 0.05, wx, 0.07, wz, 8)), "#2b2f33");
  bags.forEach((b, i) => S.add(P(boxGeo(0.5 - i * 0.04, 0.3, 0.72 - i * 0.08, 0, 0.4 + i * 0.31, 0.02, i * 0.12)), b));
}
/** A suitcase standing on its wheels, its handle up. */
function suitcaseS(S: Smalls, x: number, z: number, rot: number, color: string, h = 0.62) {
  const P = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z);
  S.add(P(boxGeo(0.42, h, 0.26, 0, h / 2 + 0.04, 0)), color);
  for (const s of [-1, 1]) S.add(P(boxGeo(0.02, 0.3, 0.02, s * 0.1, h + 0.19, 0)), "#3a3d42");
  S.add(P(boxGeo(0.24, 0.03, 0.04, 0, h + 0.34, 0)), "#3a3d42");
}
/** A long planter box with a row of bushes. */
function planterS(c: Ctx, S: Smalls, x: number, z: number, w: number, d: number, box = "#e6e9ee") {
  S.add(boxGeo(w, 0.55, d, x, 0.275, z), box);
  S.add(boxGeo(w - 0.12, 0.05, d - 0.12, x, 0.56, z), "#5a4636");
  const n = Math.max(1, Math.round(w / 0.8));
  for (let i = 0; i < n; i++) S.add(new THREE.IcosahedronGeometry(0.38, 0).scale(1, 0.9, 1).translate(x - w / 2 + (i + 0.5) * (w / n), 0.86, z), i % 2 ? "#5fa24b" : "#4c8c3c");
  c.col.addBox(x, z, w, d);
}
/** The airport's welcome on its west wall: the harbor at the end of the day, the lighthouse, maple leaves. */
function welcomeMural() {
  return canvasTex(1024, 320, (x) => {
    const sky = x.createLinearGradient(0, 0, 0, 200);
    sky.addColorStop(0, "#7fc0ea"); sky.addColorStop(1, "#ffe7c4");
    x.fillStyle = sky; x.fillRect(0, 0, 1024, 320);
    x.fillStyle = "#8fb873"; x.beginPath(); x.moveTo(0, 210); x.quadraticCurveTo(180, 120, 380, 205); x.quadraticCurveTo(560, 150, 760, 212); x.lineTo(1024, 190); x.lineTo(1024, 320); x.lineTo(0, 320); x.fill();
    x.fillStyle = "#2f8fb0"; x.fillRect(0, 222, 1024, 98);
    x.fillStyle = "rgba(255,255,255,0.35)"; for (let i = 0; i < 26; i++) x.fillRect((i * 97) % 1024, 232 + (i * 37) % 80, 34, 3);
    // the lighthouse on its rocks
    x.fillStyle = "#8d8f93"; x.beginPath(); x.ellipse(860, 236, 86, 22, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#f5f5f0"; x.beginPath(); x.moveTo(836, 232); x.lineTo(846, 82); x.lineTo(874, 82); x.lineTo(884, 232); x.fill();
    x.fillStyle = "#c8392f"; x.fillRect(840, 170, 40, 22); x.fillRect(843, 112, 34, 20); x.beginPath(); x.moveTo(840, 62); x.lineTo(860, 40); x.lineTo(880, 62); x.fill();
    x.fillStyle = "#fff2b0"; x.fillRect(848, 62, 24, 20);
    // houses along the shore, a boat
    ["#e9d8c4", "#ffd9a8", "#b8d8d8", "#f2d492", "#d7c0e0"].forEach((c, i) => { x.fillStyle = c; x.fillRect(430 + i * 62, 180 - (i % 2) * 10, 50, 44 + (i % 2) * 10); x.fillStyle = "#7a4b3a"; x.beginPath(); x.moveTo(424 + i * 62, 180 - (i % 2) * 10); x.lineTo(455 + i * 62, 156 - (i % 2) * 10); x.lineTo(486 + i * 62, 180 - (i % 2) * 10); x.fill(); });
    x.fillStyle = "#f4f1ea"; x.beginPath(); x.moveTo(690, 262); x.lineTo(790, 262); x.lineTo(772, 284); x.lineTo(704, 284); x.fill(); x.fillStyle = "#b5382c"; x.fillRect(690, 259, 100, 5); x.fillStyle = "#f4f1ea"; x.fillRect(742, 238, 30, 22);
    // maple leaves coming down on the left, the words
    const leaf = (cx: number, cy: number, s: number, a: number, col: string) => {
      x.save(); x.translate(cx, cy); x.rotate(a); x.scale(s, -s); x.fillStyle = col; x.beginPath();
      const h: [number, number][] = [[0.03, -0.5], [0.04, -0.3], [0.3, -0.38], [0.24, -0.18], [0.52, -0.06], [0.4, 0.05], [0.48, 0.28], [0.27, 0.2], [0.2, 0.4], [0.09, 0.3], [0, 0.56]];
      h.forEach(([px, py], i) => (i ? x.lineTo(px, py) : x.moveTo(px, py)));
      for (let i = h.length - 2; i >= 0; i--) x.lineTo(-h[i][0], h[i][1]);
      x.fill(); x.restore();
    };
    [[70, 60, 62, 0.4, "#c8392f"], [200, 36, 40, -0.5, "#e8833a"], [318, 92, 34, 0.9, "#f2b440"], [40, 180, 36, -0.2, "#e8833a"], [960, 50, 44, 0.6, "#c8392f"], [985, 150, 30, -0.7, "#f2b440"]].forEach(([cx, cy, sc, a, col]) => leaf(cx as number, cy as number, sc as number, a as number, col as string));
    x.fillStyle = "#1d3f73"; x.textAlign = "center"; x.font = "800 64px Nunito, Arial"; x.fillText("Welcome to Maple Harbor", 400, 96);
    x.strokeStyle = "#1d3f73"; x.lineWidth = 10; x.strokeRect(5, 5, 1014, 310);
  });
}
/** An office desk in the smalls: its top and legs, a monitor (the screen towards the chair), a keyboard and the chair.
 *  `rot` turns it (0: the person sits on the south side, facing north). */
function deskS(c: Ctx, S: Smalls, x: number, z: number, rot: number, chair = "#2d3a4a") {
  const P = (g: THREE.BufferGeometry) => g.rotateY(rot).translate(x, 0, z);
  S.add(P(boxGeo(1.6, 0.06, 0.8, 0, 0.75, 0)), "#e9e4da");
  for (const s of [-0.72, 0.72]) S.add(P(boxGeo(0.06, 0.72, 0.7, s, 0.36, 0)), "#7a7a7a");
  S.add(P(boxGeo(0.62, 0.4, 0.04, 0, 1.08, -0.22)), "#1d1d1d");
  S.add(P(boxGeo(0.56, 0.33, 0.01, 0, 1.09, -0.195)), "#8fc3e0");
  S.add(P(boxGeo(0.06, 0.2, 0.06, 0, 0.86, -0.24)), "#1d1d1d");
  S.add(P(boxGeo(0.44, 0.02, 0.14, 0, 0.79, 0.1)), "#2b2f33");
  S.add(P(boxGeo(0.5, 0.08, 0.5, 0, 0.47, 0.68)), chair);
  S.add(P(boxGeo(0.5, 0.55, 0.07, 0, 0.82, 0.94)), chair);
  S.add(P(cylGeo(0.03, 0.03, 0.42, 0, 0.22, 0.68, 6)), "#3a3d42");
  S.add(P(cylGeo(0.26, 0.26, 0.04, 0, 0.03, 0.68, 10)), "#3a3d42");
  c.col.addBox(x, z, Math.abs(Math.cos(rot)) * 1.6 + Math.abs(Math.sin(rot)) * 0.8, Math.abs(Math.sin(rot)) * 1.6 + Math.abs(Math.cos(rot)) * 0.8, "counter");
  c.col.addCircle(x + Math.sin(rot) * 0.78, z + Math.cos(rot) * 0.78, 0.3);
}
/** The strip over the bank's windows: "Teller 1 · 2 · 3" over the three panes (x −3.3, 0, 3.3; the strip is 9.9 m). */
function tellerStrip() {
  return canvasTex(1536, 40, (x) => {
    x.fillStyle = "#1f4f8a"; x.fillRect(0, 0, 1536, 40);
    x.fillStyle = "#c9a227"; x.fillRect(0, 0, 1536, 3); x.fillRect(0, 37, 1536, 3);
    x.fillStyle = "#ffffff"; x.font = "800 25px Nunito, Arial"; x.textAlign = "center"; x.textBaseline = "middle";
    [-3.3, 0, 3.3].forEach((gx, i) => x.fillText(`Teller ${i + 1}`, ((gx + 4.95) / 9.9) * 1536, 21));
  });
}
/** A post office poster: a sheet of stamps ("Stamps sold here") or a postcard of the harbour ("Send a postcard!"). */
function postPoster(kind: "stamps" | "postcard") {
  return canvasTex(200, 260, (x) => {
    x.fillStyle = kind === "stamps" ? "#2c4f8f" : "#fdf3df"; x.fillRect(0, 0, 200, 260);
    x.textAlign = "center"; x.font = "800 24px Nunito, Arial";
    if (kind === "stamps") {
      x.fillStyle = "#ffffff"; x.fillText("STAMPS", 100, 36); x.font = "700 18px Nunito, Arial"; x.fillText("sold here", 100, 60);
      ["#e45b4f", "#f2c14e", "#6fbf73", "#4a7bb7", "#b5838d", "#f28c28"].forEach((col, i) => {
        const sx = 26 + (i % 3) * 52, sy = 84 + Math.floor(i / 3) * 74;
        x.fillStyle = "#ffffff"; x.fillRect(sx, sy, 46, 62);
        x.fillStyle = col; x.fillRect(sx + 6, sy + 6, 34, 40);
        x.fillStyle = "#2c4f8f"; x.font = "800 11px Arial"; x.fillText("USA", sx + 23, sy + 58);
      });
      x.fillStyle = "#ffd166"; x.font = "800 20px Nunito, Arial"; x.fillText("Forever", 100, 246);
    } else {
      x.fillStyle = "#8fd3f0"; x.fillRect(16, 16, 168, 130);
      x.fillStyle = "#3a86b0"; x.fillRect(16, 104, 168, 42);
      x.fillStyle = "#ffffff"; x.fillRect(120, 46, 18, 60); x.fillStyle = "#e45b4f"; x.fillRect(120, 46, 18, 12); x.fillRect(120, 76, 18, 10); // the lighthouse
      x.fillStyle = "#f2c14e"; x.beginPath(); x.arc(52, 48, 16, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#e45b4f"; x.fillText("Send a", 100, 184); x.fillText("postcard!", 100, 214);
      x.strokeStyle = "#c8a27a"; x.lineWidth = 6; x.strokeRect(3, 3, 194, 254);
    }
  });
}
/** The cork notice board at the police station: a missing dog, bike safety, a wanted poster, neighborhood watch, lost and found. */
function policeBoard() {
  return canvasTex(440, 260, (x) => {
    x.fillStyle = "#c19564"; x.fillRect(0, 0, 440, 260);
    for (let i = 0; i < 260; i++) { x.fillStyle = i % 2 ? "rgba(110,70,30,0.22)" : "rgba(255,240,210,0.18)"; x.fillRect((i * 97) % 440, (i * 53) % 260, 3, 3); }
    x.strokeStyle = "#6b4a2a"; x.lineWidth = 12; x.strokeRect(6, 6, 428, 248);
    const paper = (px: number, py: number, w: number, h: number, bg: string, title: string, tc: string, rot: number, draw?: () => void) => {
      x.save(); x.translate(px + w / 2, py + h / 2); x.rotate(rot); x.translate(-w / 2, -h / 2);
      x.fillStyle = "rgba(0,0,0,0.18)"; x.fillRect(3, 4, w, h);
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = tc; x.font = `800 ${title.length > 9 ? 13 : 19}px Nunito, Arial`; x.textAlign = "center"; x.fillText(title, w / 2, 22);
      draw?.();
      x.fillStyle = "#d62828"; x.beginPath(); x.arc(w / 2, 6, 5, 0, Math.PI * 2); x.fill();
      x.restore();
    };
    paper(22, 24, 116, 140, "#ffffff", "MISSING", "#c62828", -0.04, () => {
      x.fillStyle = "#8e9196"; x.fillRect(28, 60, 60, 34); x.fillRect(74, 44, 28, 26); x.fillRect(32, 92, 10, 18); x.fillRect(74, 92, 10, 18); // a gray dog
      x.fillStyle = "#1d1d1d"; x.fillRect(96, 52, 5, 5); x.font = "700 12px Arial"; x.fillText("Call 555-0134", 58, 128);
    });
    paper(158, 28, 124, 96, "#ffe9a8", "BIKE SAFETY", "#2a3f66", 0.03, () => {
      x.strokeStyle = "#2a3f66"; x.lineWidth = 4; for (const cx of [36, 88]) { x.beginPath(); x.arc(cx, 66, 16, 0, Math.PI * 2); x.stroke(); }
      x.beginPath(); x.moveTo(36, 66); x.lineTo(60, 44); x.lineTo(88, 66); x.moveTo(60, 44); x.lineTo(54, 66); x.lineTo(36, 66); x.stroke();
    });
    paper(300, 22, 118, 146, "#f4ecd8", "WANTED", "#1d1d1d", 0.05, () => {
      x.fillStyle = "#6b5a48"; x.beginPath(); x.arc(59, 72, 24, 0, Math.PI * 2); x.fill(); x.fillRect(27, 96, 64, 30);
      x.fillStyle = "#1d1d1d"; x.font = "800 13px Arial"; x.fillText("$500 REWARD", 59, 140);
    });
    paper(160, 146, 128, 96, "#d8ecff", "NEIGHBORHOOD WATCH", "#2a3f66", -0.03, () => {
      x.fillStyle = "#2a3f66"; x.beginPath(); x.ellipse(64, 60, 30, 16, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#ffffff"; x.beginPath(); x.arc(64, 60, 9, 0, Math.PI * 2); x.fill();
    });
    paper(28, 186, 112, 56, "#f7c6c6", "Lost & Found", "#8a1f2a", 0.04);
    paper(310, 184, 104, 58, "#ffffff", "Open 24/7", "#2a3f66", -0.05);
  });
}

// ---------------------------------------------------------------------------
// Rooms

function poolHall(c: Ctx) {
  const { M, col, g } = c;
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    M.add("pool-" + color, mat(color), boxGeo(w, h, d, x, y, z));
  const cyl = (top: number, base: number, h: number, x: number, y: number, z: number, color: string) =>
    M.add("pool-" + color, mat(color), cylGeo(top, base, h, x, y, z, 12));
  const walnut = "#503123", edge = "#83563b", brass = "#c7a262";
  const table = new TableView();
  table.setRack(rack(401));
  g.add(table.root);
  col.addBox(0, 0, TABLE_X * 2, TABLE_Z * 2);

  // Walnut wainscot with raised panels and a cap rail.
  box(11, 1.0, 0.08, 0, 0.55, -4.96, walnut);
  box(11, 0.09, 0.13, 0, 1.07, -4.92, edge);
  for (const side of [-1, 1]) {
    box(0.08, 1.0, 10, side * 5.46, 0.55, 0, walnut);
    box(0.13, 0.09, 10, side * 5.42, 1.07, 0, edge);
    for (let z = -4.6; z <= 4.6; z += 0.7) box(0.10, 0.74, 0.035, side * 5.44, 0.60, z, edge);
  }
  for (let x = -5.2; x <= 5.2; x += 0.7) box(0.035, 0.74, 0.10, x, 0.60, -4.94, edge);

  // The lamp is placed at the far lip of the canopy sightline for the overhead table camera.
  box(1.9, 0.06, 0.09, 0, 2.76, -0.82, brass);
  for (const x of [-0.78, 0.78]) cyl(0.016, 0.016, 1.4, x, 3.44, -0.82, brass);
  for (const x of [-0.54, 0, 0.54]) {
    cyl(0.095, 0.22, 0.21, x, 2.61, -0.82, "#355848");
    cyl(0.21, 0.21, 0.025, x, 2.50, -0.82, brass);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.183, 16).rotateX(Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: "#ffe0a2", toneMapped: false }));
    glow.position.set(x, 2.485, -0.82); g.add(glow);
  }
  const light = new THREE.PointLight("#ffd3a0", 12, 5, 2);
  light.position.set(0, 2.38, -0.62); g.add(light);
  box(1.6, 0.021, 0.021, 0.1, 2.73, -1.76, brass);
  for (const x of [-0.72, 0.92]) cyl(0.018, 0.018, 1.48, x, 3.44, -1.76, brass);
  for (let i = 0; i < 10; i++) {
    box(0.055, 0.085, 0.08, i < 5 ? -0.65 + 0.085 * i : 0.48 + 0.085 * (i - 5), 2.73, -1.76, i < 5 ? "#ad5146" : "#e0b762");
  }

  counter(c, -3.05, -4.15, 3.82, 0.94, walnut, edge);
  for (const x of [-4.25, -3.05, -1.85]) {
    cyl(0.24, 0.24, 0.09, x, 0.695, -3.05, "#9d493d");
    cyl(0.052, 0.075, 0.62, x, 0.35, -3.05, walnut);
    cyl(0.19, 0.21, 0.045, x, 0.035, -3.05, brass);
    cyl(0.13, 0.13, 0.025, x, 0.34, -3.05, brass);
    col.addCircle(x, -3.05, 0.25);
  }
  for (let i = 0; i < 7; i++) {
    const x = -4.57 + i * 0.13, color = ["#c27538", "#a64045", "#6a9572", "#ceac61"][i % 4];
    cyl(0.037, 0.049, 0.19, x, 1.15, -4.16, color);
    cyl(0.024, 0.027, 0.076, x, 1.27, -4.16, color);
    cyl(0.028, 0.028, 0.024, x, 1.315, -4.16, "#ede1bf");
  }
  box(0.64, 0.13, 0.5, -1.65, 1.11, -4.13, "#a84637");
  box(0.65, 0.12, 0.52, -1.65, 1.73, -4.13, "#a84637");
  M.add("popcorn-glass", mat("#f5dfaa", { transparent: 0.19 }), boxGeo(0.59, 0.52, 0.432, -1.65, 1.42, -4.13), false);
  for (const x of [-1.94, -1.36]) for (const z of [-4.34, -3.92]) box(0.032, 0.57, 0.032, x, 1.43, z, brass);
  for (let i = 0; i < 18; i++) {
    M.add("popcorn", mat(i % 3 ? "#fff0bd" : "#efc878"),
      new THREE.IcosahedronGeometry(0.045 + c.r() * 0.025, 0).translate(-1.88 + c.r() * 0.47, 1.22 + c.r() * 0.09, -4.28 + c.r() * 0.27));
  }
  const neon = canvasTex(512, 128, (x) => {
    x.fillStyle = "#202a26"; x.fillRect(0, 0, 512, 128);
    x.shadowColor = "#e19659"; x.shadowBlur = 14;
    x.strokeStyle = "#cf8964"; x.lineWidth = 3;
    x.strokeRect(13, 15, 486, 98);
    x.fillStyle = "#ffe1a5";
    x.font = "700 39px Georgia"; x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("THE CORNER POCKET", 256, 66, 452);
  });
  wallPanel(c, neon, -3.05, 2.82, -4.91, 3.48, 0.87);
  sign(c, "CALL YOUR SHOT", 0.35, 3.25, -4.91, 2.5, "#21342b", "#e9e1c6");

  // Along the right wall, varnished cue rack and a cork dartboard.
  for (const y of [0.49, 1.48, 2.2]) box(0.19, 0.09, 1.26, 5.27, y, -1.83, edge);
  for (let i = 0; i < 5; i++) {
    const cue = makeCue(); cue.position.set(5.18, 1.84 + 0.05 * (i % 2), -2.26 + i * 0.21); g.add(cue);
  }
  const dart = canvasTex(128, 128, (x) => {
    x.fillStyle = "#3c2924"; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 20; i++) {
      const a = i * Math.PI / 10, b = (i + 1) * Math.PI / 10;
      for (const [r, color] of [[57, i % 2 ? "#a74044" : "#478363"], [50, i % 2 ? "#292d2c" : "#e3cba4"],
        [32, i % 2 ? "#a74044" : "#478363"], [27, i % 2 ? "#292d2c" : "#e3cba4"]] as const) {
        x.fillStyle = color; x.beginPath(); x.moveTo(64, 64); x.arc(64, 64, r, a, b); x.fill();
      }
    }
    for (const [r, color] of [[9, "#468265"], [4, "#be4740"]] as const) {
      x.fillStyle = color; x.beginPath(); x.arc(64, 64, r, 0, Math.PI * 2); x.fill();
    }
  });
  wallPanel(c, dart, 5.39, 2.12, 0.02, 0.79, 0.79, -Math.PI / 2);
  framedArt(c, 17, 1.96, 2.15, -4.91, 0.89, 0.72);
  framedArt(c, 37, 3.02, 2.25, -4.91, 1.0, 0.77);
  framedArt(c, 61, 4.21, 2.13, -4.91, 0.83, 0.67);

  const jx = -4.72, jz = -0.34;
  box(0.87, 1.15, 0.59, jx, 0.65, jz, "#513b37");
  M.add("jukebox-top", mat("#b76e45"), new THREE.CylinderGeometry(0.434, 0.434, 0.59, 16)
    .rotateX(Math.PI / 2).translate(jx, 1.22, jz));
  box(0.74, 0.49, 0.02, jx, 0.51, jz + 0.303, "#352f32");
  for (let i = 0; i < 8; i++) box(0.59, 0.014, 0.021, jx, 0.34 + i * 0.045, jz + 0.32, brass);
  const jukeboxGlow = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.377, 20, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: "#ff8d70", toneMapped: false }));
  jukeboxGlow.position.set(jx, 1.22, jz + 0.305); g.add(jukeboxGlow);
  sign(c, "JUKEBOX", jx, 1.32, jz + 0.312, 0.56, "#384150", "#f9cf91");
  col.addBox(jx, jz, 0.87, 0.63);

  addCabinets(g, col);
}

/** Single batch for the millwork, floor and desk. The printed instruction is the only mapped face. */
function passportRoom({ M, col, g, w, d }: Ctx) {
  const add = (geo: THREE.BufferGeometry, color: string) => M.add("hall-" + color, mat(color), geo, false);
  const slab = (x: number, y: number, z: number, width: number, height: number, depth: number, color: string) =>
    add(boxGeo(width, height, depth, x, y, z), color);
  const ink = "#315648", spruce = "#628274", brass = "#bf9759", oak = "#b69168", walnut = "#81604a";
  const deskZ = -1.3, back = -d / 2;
  // Wide staggered boards. The darker substrate is visible only in the joints.
  const boards = ["#a88868", "#ad906f", "#b19676", "#a88c70"];
  const floorFace = (width: number, depth: number, x: number, z: number, y: number, color: string) =>
    add(new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(x, y, z), color);
  floorFace(w, d, 0, 0, -.005, "#795e48");
  for (let row = 0; row < 14; row++) {
    const z = back + (row + .5) * d / 14;
    for (let left = -w / 2 - row % 3 * .82, board = 0; left < w / 2; left += 2.48, board++) {
      const lo = Math.max(-w / 2, left), hi = Math.min(w / 2, left + 2.48);
      floorFace(hi - lo - .014, d / 14 - .012, (lo + hi) / 2, z, 0, boards[(board + row) % boards.length]);
    }
  }
  // Reeded green paneling and the town's gilt maple medallion behind the counter.
  slab(0, .67, back + .01, w, 1.34, .09, spruce);
  slab(0, 1.34, back + .06, w, .07, .14, walnut);
  for (let i = -4; i <= 4; i++) add(new THREE.PlaneGeometry(.065, 1.26).translate(i, .68, back + .065), "#759486");
  for (const x of [-1, 1]) {
    slab(x * (w / 2 - .02), .67, 0, .08, 1.34, d, spruce);
    slab(x * (w / 2 - .05), 1.34, 0, .13, .07, d, walnut);
  }
  const panel = (x: number, y: number, z: number, width: number, height: number, color: string) =>
    add(new THREE.PlaneGeometry(width, height).translate(x, y, z), color);
  for (const x of [-2.45, 2.45]) {
    // Pale, divided-light windows frame the seal without a lamp or another texture.
    panel(x, 2.44, back + .012, 1.46, 1.42, "#997e5d");
    panel(x, 2.44, back + .022, 1.39, 1.35, "#ede2c5");
    for (const dx of [-.306, .306]) for (const [y, h, tint] of [[2.27, .75, "#b5c7bc"], [2.91, .43, "#c6d8d1"]] as const)
      panel(x + dx, y, back + .028, .55, h, tint);
    slab(x, 1.74, back + .085, 1.54, .065, .17, "#d9c3a2");
  }
  const medallionY = 2.33;
  add(new THREE.CircleGeometry(.47, 32).translate(0, medallionY, back + .028), brass);
  add(new THREE.CircleGeometry(.435, 32).translate(0, medallionY, back + .033), ink);
  add(leafShape().scale(.52, .52, 1).translate(0, medallionY, back + .038), "#dcc49b");
  // The cabinet's recessed panels, raised lip and brass line read at the lower entry angle.
  slab(0, .07, deskZ, 2.13, .14, .82, walnut);
  slab(0, .53, deskZ, 2.24, .79, .91, oak);
  for (const x of [-.72, 0, .72]) {
    panel(x, .54, deskZ + .466, .64, .57, "#876648");
    panel(x, .54, deskZ + .470, .59, .51, "#b38b64");
  }
  slab(0, .93, deskZ, 2.4, .13, 1.14, walnut);
  slab(0, 1.006, deskZ, 2.4, .05, 1.14, "#b18b61");
  slab(0, .955, deskZ + .572, 2.30, .018, .01, brass);
  col.addBox(0, deskZ, 2.4, 1.14, "counter");
  slab(0, 1.039, deskZ, 2.10, .014, .93, "#345a4c");
  const bookX = -.27;
  slab(bookX, 1.075, deskZ + .025, 1.16, .055, .76, "#283f36");
  for (const side of [-1, 1]) {
    const x = bookX + side * .269, tilt = side * .11;
    const leaf = (width: number, height: number, depth: number, y: number, color: string) =>
      add(boxGeo(width, height, depth, 0, 0, 0).rotateZ(tilt).translate(x, y, deskZ + .025), color);
    leaf(.53, .085, .70, 1.147, "#dbcdb3");
    leaf(.53, .015, .70, 1.196, "#f6f4ec");
    // The fore-edge of the folded sheets catches a narrow horizontal highlight.
    add(new THREE.PlaneGeometry(.51, .012).rotateZ(tilt).translate(x, 1.15, deskZ + .376), "#f3ead5");
  }
  for (let i = 0; i < 4; i++) {
    const length = i === 3 ? .19 : .32;
    add(boxGeo(length, .004, .011, 0, 0, 0).rotateZ(-.11).translate(bookX - .27, 1.212, deskZ - .16 + i * .052), "#849387");
  }
  add(new THREE.RingGeometry(.071, .084, 20).rotateX(-Math.PI / 2).rotateZ(.11).translate(bookX + .269, 1.214, deskZ + .04), spruce);
  add(leafShape().scale(.10, .10, 1).rotateX(-Math.PI / 2).rotateZ(.11).translate(bookX + .269, 1.215, deskZ + .04), spruce);
  slab(bookX + .01, 1.121, deskZ + .405, .052, .017, .12, "#995441");
  // A raised wood rim frames the felt. Leave space between the pad and the stamp.
  slab(.63, 1.09, deskZ + .19, .41, .084, .33, walnut);
  slab(.63, 1.138, deskZ + .19, .345, .024, .263, "#172d29");
  slab(.70, 1.079, deskZ - .22, .26, .067, .21, "#2a3932");
  slab(.70, 1.133, deskZ - .22, .27, .057, .22, oak);
  const handle = [[.059, 0], [.068, .026], [.045, .085], [.081, .14], [.099, .18], [.094, .22], [.055, .247], [0, .25]]
    .map(([radius, y]) => new THREE.Vector2(radius, y));
  add(new THREE.LatheGeometry(handle, 9).translate(.70, 1.159, deskZ - .22), "#73442e");
  add(cylGeo(.065, .065, .026, .70, 1.175, deskZ - .22, 10), brass);
  const card = townHallDeskCard();
  card.rotation.x = -.27;
  card.position.set(bookX, 1.305, deskZ - .465);
  g.add(card);
}

const B: Record<string, () => Interior> = {
  ...(LIBRARY_ENABLED && { library: () => {
    const it = room("library", 12, 10, "#b28c69", "#f6eedc", furnishLibrary, [], { accent: "#a67c56", warm: true });
    it.onEnter = mountLibraryCovers;
    it.camera = LIBRARY_VIEW;
    it.spots = Object.fromEntries(LIBRARY_STOPS.map(({ id, approach }) => [id, approach]));
    return it;
  } }),
  "town-hall": () => room("town-hall", 9, 7, "#876954", "#dfd5bd", passportRoom, [], { floorKind: "planks", accent: "#475c4d", entryZ: 1.45 }),
  "pool-hall": () => room("pool-hall", 11, 10, "#67493d", "#294838", poolHall,
    [{ npc: "tina", ...TINA_HOME, ax: 1.55, az: 1.28 }], { accent: "#503123", warm: true }),
  "sunny-cup": () => room("sunny-cup", 16, 12, "#c89b6d", "#fbe8cf", (c) => {
    if (ROAD_EDITION.id === "maple-harbor" && !STYLED) sunnyCupCounter(c);
    else counter(c, -2, -3.2, 7, 1.1, "#8a5a3c", "#e8d9c2");
    const props = new THREE.Group();
    props.name = "sunny-cup-counter-props";
    const M = new Merger();
    const steel = mat("#b6c9c1"), trim = mat("#26564e");
    const espressoX = -3.34;
    // Recess the rear housing between the steel sides. The hood and counter cover its top and bottom.
    M.add("espresso-back", mat("#253e3a"), boxFaces(1.04, 0.67, 0.18, [0, 1, 4, 5]).translate(espressoX, 1.415, -3.61));
    for (const side of [-1, 1]) M.add("espresso-side", steel,
      boxFaces(0.13, 0.64, 0.55, [0, 1, 4, 5]).translate(espressoX + side * 0.47, 1.419, -3.4));
    const hoodZ = -3.4, hoodDepth = 0.62, trimClearance = 0.006;
    M.add("espresso-hood", steel, boxGeo(1.12, 0.19, hoodDepth, espressoX, 1.81, hoodZ));
    M.add("espresso-trim", trim, new THREE.PlaneGeometry(1.12, 0.048)
      .translate(espressoX, 1.736, hoodZ + hoodDepth / 2 + trimClearance));
    const trayY = 1.12, trayHeight = 0.07, drainY = trayY + trayHeight / 2 + trimClearance;
    M.add("espresso-tray", steel, boxFaces(0.83, trayHeight, 0.50, [0, 1, 2, 4]).translate(espressoX, trayY, -3.33));
    M.add("espresso-drain", trim, new THREE.PlaneGeometry(0.72, 0.37).rotateX(-Math.PI / 2).translate(espressoX, drainY, -3.33));
    const headZ = -3.18, rightHead = espressoX + 0.20;
    for (const x of [espressoX - 0.20, rightHead]) {
      M.add("espresso-head", steel, boxGeo(0.18, 0.072, 0.16, x, 1.68, headZ));
      M.add("espresso-outlet", trim, new THREE.CylinderGeometry(0.044, 0.032, 0.083, 4, 1, true)
        .translate(x, 1.603, headZ));
    }
    const cupHeight = 0.102;
    for (const [x, y, z, height] of [[espressoX - 0.37, 1.944, -3.36, 0.078], [rightHead, drainY + cupHeight / 2, headZ, cupHeight]]) M.add("espresso-cup", mat("#fff3d6"),
      new THREE.CylinderGeometry(0.066, 0.046, height, 6, 1, true).translate(x, y, z));
    M.add("espresso-cup", mat("#fff3d6"),
      new THREE.RingGeometry(0.052, 0.066, 6).rotateX(-Math.PI / 2).translate(rightHead, drainY + cupHeight, headZ));
    M.add("register", mat("#34495e"), boxGeo(0.5, 0.35, 0.4, 0.6, 1.25, -3.1));
    M.build(props, { name: "sunny-cup-counter" });
    const tray = pastryTray(1.84, 0.57, "#714033", "#452b27");
    ["croissant", "blueberry_muffin", "cinnamon_roll", "donut"].forEach((id, i) =>
      tray.push(...placePastry(pastryParts(id, "case"), -0.67 + i * 0.44, 0.044, 0, 1.32, i * 0.21)));
    const display = cafeBatch(tray, "barista-case-pastries");
    const glass = pastryGlass(1.84, 0.57, 0.34);
    display.position.set(-1.6, 1.08, -3.1);
    glass.position.copy(display.position);
    props.add(display, glass);
    c.g.add(props);
    if (radioConfig()) {
      const cue = wallPanel(c, textTexture(KARAOKE_UI.direction, { bg: "#223b52", fg: "#faf5e9", w: 512, h: 128 }), 0, 0.70, -2.64, 2.0, 0.5);
      cue.name = "karaoke-wayfinding"; // PANEL_OFF puts its door-facing surface at z = -2.63.
    }
    cafeMenu(c, "drinks", "SUNNY CUP · DRINKS", ["small · medium · large|", "Latte|$4.25 · 4.75 · 5.25", "Cappuccino|$4.00 · 4.50 · 5.00",
      "Americano|$3.00 · 3.50 · 4.00", "Mocha|$4.75 · 5.25 · 5.75", "Drip Coffee|$2.50 · 3.00 · 3.50",
      "Hot Chocolate|$3.50 · 4.00 · 4.50", "Espresso · Flat White|$2.75 · $4.50", "Tea (black, green, mint, chamomile)|$3.00",
      "Oat, almond or soy milk|+$0.75", "Iced drinks|+$0.50"], -3.6, 4.2, 3.2, 0.24);
    cafeMenu(c, "food", "FOOD", ["Croissant|$3.25", "Muffin (blueberry, chocolate)|$3.50", "Cinnamon Roll|$3.75",
      "Bagel|$3.00", "Cookie|$2.50", "Turkey Sandwich|$7.25"], 0.9, 3.2, 2);
    sign(c, "Wi-Fi: SunnyCup · password: sunnycup22", 4.8, 2.9, -c.d / 2 + 0.2, 3.4, "#fff8e8", "#8a5a3c");
    for (const [tx, tz] of [[3, 0.5], [5.8, -1.8], [5.8, 2.6], [-5.6, 1.5], [0.4, 3]]) {
      if (tx === 5.8 && tz === 2.6 && radioConfig()) addKaraokeBooth(c.g, c.col);
      else table(c, tx, tz, { round: true, cloth: "#f7f1e6", chairs: 2, chairColor: "#e8743b" });
    }
    windowBack(c, 5.2, 3.8);
    plant(c, -7.2, -5.2); plant(c, 7.2, 5, 0.8);
    lamp(c, -6.25, -1.5); lamp(c, 0, -1.5); lamp(c, 3.6, 0.8);
    rug(c, 0, 1, 6, 3.5, "#e8c07a");
  }, [{ npc: "mia", x: -0.15, z: -4.2, rot: 0, ax: -0.15, az: -2.05 }], { floorKind: "wood", accent: "#8a5a3c", warm: true }),

  trattoria: () => room("trattoria", 18, 14, "#a8745a", "#f4e1c8", (c) => {
    c.M.add("host-foot", mat("#503629"), boxGeo(0.75, 0.11, 0.51, -5.5, 0.055, 4.2));
    c.M.add("host-stand", mat("#684634"), boxGeo(0.56, 0.82, 0.42, -5.5, 0.51, 4.2));
    c.M.add("host-top", mat("#855f45"), profile([[-0.30, 0.89], [0.30, 0.89], [0.30, 1.05], [-0.30, 0.93]], 0.9)
      .rotateY(-Math.PI / 2).translate(-5.5, 0, 4.2));
    const onLectern = (g: THREE.BufferGeometry) => g.rotateX(-Math.PI / 2 - Math.atan(0.2)).translate(-5.5, 0.996, 4.20);
    c.M.addVisual("host-book-spine", mat("#914b43"), onLectern(new THREE.PlaneGeometry(0.55, 0.37)));
    for (const side of [-1, 1]) {
      c.M.addVisual("host-book-page", mat(side < 0 ? "#eee3cb" : "#e5d7bc"),
        onLectern(new THREE.PlaneGeometry(0.235, 0.33).translate(side * 0.132, 0, 0.004)));
      for (const y of [-0.085, -0.02, 0.045]) c.M.addVisual("host-book-rule", mat("#a99478"),
        onLectern(new THREE.PlaneGeometry(0.16, 0.012).translate(side * 0.13, y, 0.005)));
    }
    c.col.addBox(-5.5, 4.2, 0.9, 0.6);
    for (const [tx, tz] of [[-4, -3], [0, -3], [4, -3], [-4, 1], [4, 1], [0, 1.5], [6.5, -0.8]]) {
      table(c, tx, tz, { cloth: "#d9c8a7", chairs: 2, w: 1.1, d: 1.1 });
      // A runner crosses between the seats; the service leaves room around the unchanged central candle.
      // Fifty added triangles per table bake into room-solid, without a separate small-prop mesh.
      c.M.addVisual("trattoria-runner", mat("#914b43"), new THREE.PlaneGeometry(1.1, 0.24).rotateX(-Math.PI / 2).translate(tx, 0.793, tz));
      for (const side of [-1, 1]) {
        c.M.addVisual("trattoria-runner", mat("#914b43"), new THREE.PlaneGeometry(0.24, 0.10).rotateY(side * Math.PI / 2).translate(tx + side * 0.551, 0.742, tz));
        c.M.addVisual("trattoria-plate", mat("#f3ebda"), new THREE.CircleGeometry(0.16, 10).rotateX(-Math.PI / 2).translate(tx, 0.798, tz + side * 0.32));
        c.M.addVisual("trattoria-well", mat("#d8d4c8"), new THREE.CircleGeometry(0.112, 10).rotateX(-Math.PI / 2).translate(tx, 0.801, tz + side * 0.32));
        c.M.addVisual("trattoria-napkin", mat("#eee2cb"), new THREE.PlaneGeometry(0.10, 0.20).rotateX(-Math.PI / 2).translate(tx + 0.25, 0.798, tz + side * 0.32));
      }
    }
    for (const [tx, tz] of [[-4, -3], [0, -3], [4, -3], [-4, 1], [4, 1], [0, 1.5]]) c.M.add("candle", mat("#fff3c4", { emissive: "#c99a2e" }), cylGeo(0.04, 0.04, 0.18, tx, 0.88, tz, 6), false);
    shelf(c, 7.4, -5.8, 3, 2.4, "#5a3a2a", ["#6b1d2a", "#8a2b3a", "#2e4a2e"], 0, 0.45);
    c.M.add("kitchen-door", mat("#5a3a2a"), boxGeo(1.6, 2.6, 0.12, -7, 1.3, -c.d / 2 + 0.1));
    wallPanel(c, textTexture("Buon appetito!", { bg: "#2e6b3a", fg: "#fff8e8", script: true }), 0, 3.2, -c.d / 2 + 0.2, 4, 1);
    wallPanel(c, menuBoard(["Minestrone|$7", "Caesar Salad|$9", "Spaghetti Bolognese|$16", "Mushroom Risotto|$17", "Grilled Salmon|$22", "Steak & Fries|$26", "Burger|$15", "Tiramisu|$8", "Chocolate Cake|$8"], "TODAY'S MENU"), 4.8, 2.8, -c.d / 2 + 0.2, 3.6, 2.25);
    framedArt(c, 5, -4, 2.6, -c.d / 2 + 0.2, 1.6, 1.2);
    lamp(c, -4, -3); lamp(c, 0, -3); lamp(c, 4, -3); lamp(c, 0, 1.5);
    plant(c, -8, 5.5); plant(c, 8, 5.5);
  }, [{ npc: "marco_host", x: -5.5, z: 3.2, rot: Math.PI / 2 }, { npc: "marco", x: 2, z: -1, rot: Math.PI / 2 }], { floorKind: "wood", accent: "#5a3a2a", warm: true }),

  threads: () => room("threads", 16, 12, "#e9e3da", "#f3eef8", (c) => {
    const clothes = ["#4a7bb7", "#735773", "#d5a644", "#eee6d6"];
    const jacket = [[-0.09, 0.37], [0.09, 0.37], [0.22, 0.28], [0.275, 0.03], [0.18, 0.005],
      [0.156, 0.12], [0.156, -0.36], [-0.156, -0.36], [-0.156, 0.12], [-0.18, 0.005], [-0.275, 0.03], [-0.22, 0.28]] as const;
    const skirt = [[-0.10, 0.37], [0.10, 0.37], [0.25, -0.30], [-0.25, -0.30]] as const;
    for (const [rx, rz] of [[-4, -1], [-4, 2.5], [1, 0.5], [1, 3.4]]) {
      c.M.add("rack", mat("#9aa5ad"), boxGeo(2.4, 0.05, 0.05, rx, 1.6, rz));
      for (const s of [-1.1, 1.1]) c.M.add("rack", mat("#9aa5ad"), cylGeo(0.03, 0.03, 1.6, rx + s, 0.8, rz, 6));
      for (let i = 0; i < 7; i++) {
        const px = rx - 1 + i * 0.33, turn = rx === -4 ? -0.35 + (i % 2 ? 0.08 : -0.08) : -1.02;
        const index = ((Math.floor(i / 2) + Math.round(rx)) % clothes.length + clothes.length) % clothes.length;
        const color = clothes[index];
        for (const side of [-1, 1]) {
          const r = turn + (side < 0 ? Math.PI : 0);
          c.M.addVisual("cloth-" + color, mat(color), profile(i % 2 ? skirt : jacket)
            .translate(0, 0, 0.012).rotateY(r).translate(px, 1.15, rz), false);
          c.M.addVisual("cloth-tab", mat("#3a3d42"), new THREE.PlaneGeometry(0.065, 0.085)
            .translate(0, 0, 0.014).rotateY(r).translate(px, 1.562, rz), false);
        }
      }
      c.col.addBox(rx, rz, 2.6, 0.7);
    }
    shelf(c, -2, -5.7, 6, 2.2, "#f4f4f4", ["#e45b4f", "#4a7bb7", "#f2c14e", "#6fbf73", "#f4f4f4", "#3d3d46", "#b5838d", "#f28c28"], 0, 0.5);
    counter(c, 4.6, -3.6, 3.4, 1, "#6b4a8a", "#f4f1ea");
    // fitting rooms
    for (const fx of [5.8, 7.2]) {
      c.M.add("fitting", mat("#8e6bb0"), boxGeo(1.3, 2.4, 0.06, fx, 1.3, 3.6), false);
      c.M.add("fitting-wall", mat("#dcd2e8"), boxGeo(0.06, 2.4, 2.2, fx - 0.65, 1.3, 4.6), false);
    }
    c.col.addBox(6.5, 4.6, 2.9, 2.2);
    sign(c, "Fitting Rooms", 6.5, 2.9, 3.55, 2.4, "#ffffff", "#6b4a8a");
    c.M.add("mirror-frame", mat("#6b4a8a"), boxGeo(0.05, 2.2, 1.2, c.w / 2 - 0.04, 1.3, -1), false);
    c.M.add("mirror", mat("#dfeef6", { emissive: "#6f8a99" }), boxGeo(0.06, 2, 1, c.w / 2 - 0.08, 1.3, -1), false);
    sign(c, "SALE 20% OFF", -4, 3.2, -c.d / 2 + 0.2, 3, "#e45b4f", "#ffffff");
    plant(c, -7.2, 5.2);
    // mannequins, tables of folded clothes, a wall of shoes, a bench by the fitting rooms, the till and shopping bags
    const S = smalls(c);
    mannequin(c, S, -6.6, -4.3, "#e76f51", "#264653");
    mannequin(c, S, -1.2, -3.9, "#2a9d8f", "#3d405b");
    mannequin(c, S, 6.9, 0.8, "#f2cc8f", "#5c4b3a");
    foldedTable(c, S, -6.7, 0.8, ["#457b9d", "#f2cc8f", "#81b29a", "#e07a5f", "#f4f1ea", "#8e6bb0"]);
    foldedTable(c, S, 4.2, 1.0, ["#e76f51", "#2a9d8f", "#e9c46a", "#3d5a80", "#f4f1ea", "#b5838d"]);
    for (const y of [0.4, 0.85, 1.3, 1.75]) {
      S.add(boxGeo(0.36, 0.03, 2.4, c.w / 2 - 0.2, y, -3.6), "#f4f4f4");
      for (let k = 0; k < 5; k++) {
        const sc = ["#3a2f2a", "#f4f1ea", "#bc4749", "#c8a272", "#264653"][(k + Math.round(y * 3)) % 5];
        for (const e of [-0.06, 0.06]) S.add(boxGeo(0.24, 0.09, 0.1, c.w / 2 - 0.22, y + 0.06, -4.55 + k * 0.48 + e), sc);
      }
    }
    c.col.addBox(c.w / 2 - 0.2, -3.6, 0.4, 2.4);
    S.add(boxGeo(1.6, 0.08, 0.45, 6.4, 0.44, 2.5), "#8e6bb0");
    for (const s of [-0.7, 0.7]) S.add(boxGeo(0.06, 0.42, 0.4, 6.4 + s, 0.21, 2.5), "#3a3d42");
    c.col.addBox(6.4, 2.5, 1.6, 0.45);
    till(S, 5.6, 1.08, -3.6, true);
    for (const [bx, bc, fold] of [[3.6, "#6b4a8a", "#503963"], [3.95, "#e8ddc8", "#b2a18c"]] as const) {
      S.add(foldedPack(0.28, 0.32, 0.78, 0, 0.12).translate(bx, 1.08, -3.55), bc);
      S.add(profile([[-0.14, 0], [-0.062, 0], [-0.1092, 0.32]]).translate(bx, 1.08, -3.489), fold);
      S.add(profile([[-0.078, 0], [-0.052, 0], [-0.052, 0.085], [0.052, 0.085],
        [0.052, 0], [0.078, 0], [0.078, 0.108], [-0.078, 0.108]], 0.012).translate(bx, 1.394, -3.537), "#3a2f2a");
    }
    rug(c, -1.5, 1.2, 9.2, 5.8, "#c9b6e4");
    rug(c, 0, 4.9, 3, 1.4, "#8e6bb0");
    lamp(c, -4, 0.8, 3.4); lamp(c, 1, 2, 3.4); lamp(c, 4.6, -2, 3.4);
    S.done();
  }, [{ npc: "chloe", x: 4.4, z: -4.6, rot: 0, ax: 4.4, az: -2.5 }], { floorKind: "wood", accent: "#6b4a8a" }),

  pharmacy: () => room("pharmacy", 14, 12, "#e8ecef", "#f4faf7", (c) => {
    const goods = ["#ffffff", "#e45b4f", "#4a7bb7", "#6fbf73", "#f2c14e", "#b5838d"];
    shelf(c, -4.5, -0.5, 4, 1.9, "#f4f4f4", goods, 0, 0.6);
    shelf(c, -4.5, 2.8, 4, 1.9, "#f4f4f4", goods, 0, 0.6);
    shelf(c, 5.9, 1, 4, 2.2, "#f4f4f4", goods, Math.PI / 2, 0.5);
    counter(c, 1, -3.8, 5, 1, "#2e8b57", "#f4f4f4");
    shelf(c, 1, -5.7, 5, 2.4, "#96aaa0", goods, 0, 0.4, {
      stock: (row, i) => {
        const bottle = (i >= 4 && i < 7) || (i >= 11 && i < 14);
        if (!bottle) {
          const h = (i < 7 ? 0.29 : 0.23) - (row % 2) * 0.02;
          return [boxGeo(0.225, h, 0.26, 0, h / 2, 0), "#efe9d9"];
        }
        const h = 0.23 + (row % 2) * 0.045;
        const body = new THREE.CylinderGeometry(0.127, 0.155, h, 4, 1, true).rotateY(Math.PI / 4).translate(0, h / 2, 0.04);
        const cap = boxFaces(0.148, 0.064, 0.19, [0, 1, 2, 4]).translate(0, h + 0.028, 0.04);
        return [body, "#b97944", [cap, "#f5e8cb"]];
      },
    });
    for (const y of [0.98, 2.10]) c.M.addVisual("dispensary-shelf", mat("#527768"),
      new THREE.PlaneGeometry(5, 0.084).translate(1, y, -5.497), false);
    sign(c, "PHARMACY · Prescriptions", 1, 3.3, -c.d / 2 + 0.2, 4.4, "#2e8b57", "#ffffff");
    c.M.add("cross", mat("#3cc46b", { emissive: "#1a6b3a" }), boxGeo(0.9, 0.3, 0.06, -5.2, 3.2, -c.d / 2 + 0.2), false);
    c.M.add("cross", mat("#3cc46b", { emissive: "#1a6b3a" }), boxGeo(0.3, 0.9, 0.06, -5.2, 3.2, -c.d / 2 + 0.2), false);
    plant(c, 6, 5.2, 0.8);
    // a blood pressure corner, a vitamin stand, drop-off and pick-up signs over the counter, baskets by the door
    const S = smalls(c);
    S.add(boxGeo(0.6, 1.25, 0.7, -6.6, 0.625, 4.9), "#f4f6f8");
    S.add(boxGeo(0.02, 0.3, 0.4, -6.29, 1.05, 4.9), "#7fd1c8");
    S.add(new THREE.TorusGeometry(0.1, 0.04, 6, 12).rotateY(Math.PI / 2).translate(-6.22, 0.8, 4.9), "#2e8b57");
    c.col.addBox(-6.6, 4.9, 0.6, 0.7);
    seat(c, -5.8, 4.9, -Math.PI / 2, "#2e8b57");
    c.col.addBox(-5.8, 4.9, 0.55, 0.55);
    sign(c, "Blood Pressure", -c.w / 2 + 0.05, 2.0, 4.9, 1.4, "#2e8b57", "#ffffff", Math.PI / 2);
    S.add(cylGeo(0.42, 0.45, 0.12, 3.7, 0.06, 1.5, 16), "#e3ebe6");
    S.add(cylGeo(0.05, 0.05, 1.2, 3.7, 0.6, 1.5, 8), "#c9ced6");
    for (const [y, r] of [[0.45, 0.38], [0.8, 0.3], [1.15, 0.22]] as [number, number][]) {
      S.add(cylGeo(r, r, 0.03, 3.7, y, 1.5, 16), "#f4f6f8");
      const n = Math.round(r * 22);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; S.add(cylGeo(0.035, 0.035, 0.12, 3.7 + Math.cos(a) * r * 0.75, y + 0.075, 1.5 + Math.sin(a) * r * 0.75, 8), ["#f2c14e", "#e45b4f", "#4a7bb7", "#6fbf73"][i % 4]); }
    }
    c.col.addCircle(3.7, 1.5, 0.48);
    for (const [sx, text] of [[-0.4, "Drop off"], [2.4, "Pick up"]] as [number, string][]) {
      sign(c, text, sx, 2.55, -3.6, 1.2, "#2e8b57", "#ffffff");
      c.M.addVisual("service-panel", mat("#527768"), new THREE.PlaneGeometry(1.59, 0.57).translate(sx, 0.53, -3.298));
      for (const e of [-0.5, 0.5]) S.add(cylGeo(0.006, 0.006, WALL_H - 2.7, sx + e, (WALL_H + 2.7) / 2, -3.6, 4), "#3a3d42");
    }
    till(S, 2.3, 1.08, -3.8);
    S.add(boxGeo(3.6, 0.01, 0.08, 1, 0.006, -2.3), "#f2c14e");
    // three chairs to wait on along the east side, and a stand of sun cream and sunglasses
    for (const wz of [3.4, 4.1, 4.8]) { seat(c, 6.3, wz, -Math.PI / 2, "#2e8b57"); }
    c.col.addBox(6.3, 4.1, 0.6, 2.1);
    S.add(boxGeo(0.9, 1.5, 0.5, -1.8, 0.75, 1.2), "#e3ebe6");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) S.add(boxGeo(0.16, 0.12, 0.06, -2.15 + k * 0.23, 0.55 + r * 0.38, 1.47), ["#f2c14e", "#f4a261", "#3a3d42", "#4a90c2"][(r + k) % 4]);
    c.col.addBox(-1.8, 1.2, 0.9, 0.5);
    for (let i = 0; i < 4; i++) S.add(boxGeo(0.52, 0.12, 0.36, 2.6, 0.06 + i * 0.1, 5.2), "#d62828");
    c.col.addBox(2.6, 5.2, 0.55, 0.4);
    lamp(c, -4.5, 1.2, 3.4); lamp(c, 1, -1.5, 3.4); lamp(c, 3.7, 3, 3.4);
    S.done();
  }, [{ npc: "okafor", x: 1, z: -4.8, rot: 0, ax: 1, az: -2.7 }], { floorKind: "tile", accent: "#2e8b57" }),

  salon: () => room("salon", 12, 10, "#f0e6e8", "#fdf0f4", (c) => {
    for (const sx of [-3, 1]) {
      c.M.add("salon-chair", mat("#2b2b2b"), boxGeo(0.7, 0.5, 0.7, sx, 0.55, -2.6));
      c.M.add("salon-chair", mat("#2b2b2b"), profile([[-0.35, 0], [0.35, 0], [0.35, 0.65], [0.22, 0.8],
        [-0.22, 0.8], [-0.35, 0.65]], 0.12).translate(sx, 0.7, -2.2));
      c.M.addVisual("chair-seam", mat("#62515c"), new THREE.PlaneGeometry(0.66, 0.043).translate(sx, 0.98, -2.139));
      for (const side of [-1, 1]) c.M.addVisual("chair-arm", mat("#62515c"),
        boxFaces(0.112, 0.11, 0.50, [0, 1, 2, 4, 5]).translate(sx + side * 0.338, 0.855, -2.49));
      c.M.add("salon-base", mat("#9aa5ad"), cylGeo(0.3, 0.35, 0.3, sx, 0.15, -2.6, 10));
      c.M.add("mirror-frame", mat("#c94f7c"), boxGeo(1.35, 1.75, 0.03, sx, 1.9, -c.d / 2 + 0.02), false);
      const mirror = mat("#a7bec2", { emissive: "#465d61" });
      c.M.add("mirror", mirror, boxFaces(1.2, 1.6, 0.05, [0, 1, 2, 3, 5]).translate(sx, 1.9, -c.d / 2 + 0.05), false);
      for (const [points, surface] of [
        [[[-0.6, -0.8], [0.6, -0.8], [0.6, 0.22], [-0.6, -0.51]], mirror],
        [[[-0.6, -0.51], [0.6, 0.22], [0.6, 0.61], [-0.6, -0.12]], mat("#d8e4e1", { emissive: "#5b6d6b" })],
        [[[-0.6, -0.12], [0.6, 0.61], [0.6, 0.8], [-0.6, 0.8]], mirror],
      ] as const) c.M.addVisual("mirror-facet", surface, profile(points).translate(sx, 1.9, -c.d / 2 + 0.075), false);
      c.col.addBox(sx, -2.5, 0.8, 0.8);
    }
    c.M.add("sink", mat("#f4f4f4"), boxGeo(1, 0.9, 0.7, 4.4, 0.45, -3.8)); c.col.addBox(4.4, -3.8, 1, 0.7);
    counter(c, -4.2, 2.8, 2.2, 0.9, "#c94f7c", "#f7f1f3");
    sofa(c, 3.8, 3.2, "#f2c1d1", Math.PI, 2);
    plant(c, 5.2, 0.5, 0.8);
    sign(c, "Snip & Style", 0, 3.4, -c.d / 2 + 0.2, 3.2, "#c94f7c", "#ffffff");
    // a wash basin with its reclining chair, a hood dryer, a trolley of tools, a waiting corner, products and pictures
    const S = smalls(c);
    S.add(cylGeo(0.3, 0.24, 0.12, 4.4, 0.96, -3.8, 14), "#f4f4f4"); S.add(cylGeo(0.22, 0.22, 0.02, 4.4, 1.02, -3.8, 14), "#9aa5ad");
    S.add(boxGeo(0.7, 0.42, 0.7, 4.4, 0.42, -2.9), "#2b2b2b");
    S.add(boxGeo(0.7, 0.75, 0.1, 0, 0, 0).rotateX(-0.6).translate(4.4, 0.86, -3.3), "#2b2b2b");
    c.col.addBox(4.4, -2.9, 0.8, 0.8);
    S.add(boxGeo(0.7, 0.42, 0.7, -5.1, 0.42, -0.6), "#c94f7c"); S.add(boxGeo(0.12, 0.7, 0.7, -5.45, 0.78, -0.6), "#c94f7c");
    S.add(cylGeo(0.035, 0.035, 1.3, -5.6, 0.65, -0.6, 6), "#9aa5ad");
    S.add(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-0.5).translate(-5.25, 1.4, -0.6), "#f7f1f3");
    c.col.addBox(-5.2, -0.6, 0.9, 0.8);
    for (const y of [0.3, 0.62, 0.94]) S.add(boxGeo(0.5, 0.03, 0.38, -1.0, y, -3.7), "#c9ced6");
    for (const [lx, lz] of [[-0.23, -0.17], [0.23, -0.17], [-0.23, 0.17], [0.23, 0.17]]) S.add(cylGeo(0.015, 0.015, 0.96, -1.0 + lx, 0.48, -3.7 + lz, 5), "#9aa5ad");
    ["#c94f7c", "#8e6bb0", "#2a9d8f", "#f4a261"].forEach((col, i) => S.add(cylGeo(0.035, 0.035, 0.16, -1.15 + i * 0.1, 1.04, -3.7, 8), col));
    c.col.addBox(-1.0, -3.7, 0.55, 0.45);
    shelf(c, -5.75, 1.05, 1.5, 1.7, "#f7f1f3", ["#c94f7c", "#8e6bb0", "#2a9d8f", "#f4a261", "#ffffff"], Math.PI / 2, 0.36);
    rug(c, 3.8, 2.3, 3.2, 2.4, "#e7a3bd");
    rug(c, -1, -1.6, 6.4, 2.6, "#f2c9d8");
    // the manicure table: two chairs, a lamp, the polish bottles
    S.add(boxGeo(1.1, 0.05, 0.6, -3.3, 0.74, 1.2), "#f7f1f3");
    for (const [lx, lz] of [[-0.5, -0.25], [0.5, -0.25], [-0.5, 0.25], [0.5, 0.25]]) S.add(boxGeo(0.05, 0.72, 0.05, -3.3 + lx, 0.36, 1.2 + lz), "#c9ced6");
    ["#c94f7c", "#e63946", "#8e6bb0", "#f4a261", "#2a9d8f"].forEach((col, i) => S.add(cylGeo(0.022, 0.022, 0.07, -3.6 + i * 0.08, 0.8, 1.05, 6), col));
    S.add(cylGeo(0.012, 0.012, 0.32, -2.9, 0.92, 1.0, 5), "#3a3d42"); S.add(new THREE.ConeGeometry(0.09, 0.1, 10).translate(-2.9, 1.1, 1.08), "#f2c14e");
    c.col.addBox(-3.3, 1.2, 1.1, 0.6);
    seat(c, -3.3, 0.45, Math.PI, "#c94f7c"); seat(c, -3.3, 1.95, 0, "#c94f7c");
    coffeeTable(c, S, 3.8, 1.9);
    S.add(cylGeo(0.07, 0.05, 0.16, 3.5, 0.53, 1.85, 10), "#8e6bb0");
    for (const [fx, fy] of [[3.45, 0.66], [3.55, 0.7], [3.5, 0.74]] as [number, number][]) S.add(new THREE.SphereGeometry(0.05, 6, 5).translate(fx, fy, 1.85), "#f28fad");
    till(S, -4.6, 1.08, 2.8);
    S.add(boxGeo(0.3, 0.03, 0.22, -3.6, 1.1, 2.8, 0.2), "#1f4f8a");
    for (let i = 0; i < 4; i++) S.add(boxGeo(0.34, 0.08, 0.24, 4.4, 1.62 + i * 0.09, -c.d / 2 + 0.18), ["#ffffff", "#f7d6e0", "#ffffff", "#c94f7c"][i]);
    S.add(boxGeo(0.9, 0.03, 0.3, 4.4, 1.57, -c.d / 2 + 0.16), "#c9ced6");
    framedArt(c, 2, -5.1, 2.2, -c.d / 2 + 0.2, 0.9, 1.1);
    framedArt(c, 7, 2.85, 2.2, -c.d / 2 + 0.2, 0.8, 1.0);
    lamp(c, -3, -1.2, 3.3); lamp(c, 1, -1.2, 3.3); lamp(c, 3.8, 2.2, 3.3);
    S.done();
  }, [{ npc: "jessie", x: -1.9, z: -2.3, rot: 0 }], { floorKind: "tile", accent: "#c94f7c" }),

  bank: () => room("bank", 16, 12, "#d9d2c3", "#efe9dd", (c) => {
    counter(c, 0, -3.8, 10, 1.1, "#1f4f8a", "#e6e2d6");
    for (const gx of [-3.3, 0, 3.3]) c.M.add("teller-glass", mat("#dff3fb", { transparent: 0.3 }), boxGeo(3, 1.2, 0.05, gx, 1.7, -3.3), false);
    for (const gx of [-1.65, 1.65]) c.M.add("teller-div", mat("#1f4f8a"), boxGeo(0.08, 1.2, 1, gx, 1.7, -3.8), false);
    for (let i = -3; i <= 3; i++) c.M.add("queue-post", mat("#c9a227"), cylGeo(0.05, 0.08, 1, i * 1.2, 0.5, 0.8, 8));
    c.M.add("queue-rope", mat("#8a1f2a"), boxGeo(7.2, 0.06, 0.06, 0, 0.9, 0.8), false);
    c.col.addBox(0, 0.8, 7.4, 0.3);
    c.M.add("form-desk", mat("#e6e2d6"), boxGeo(2, 1.1, 0.8, -6, 0.55, 2.5)); c.col.addBox(-6, 2.5, 2, 0.8, "counter");
    sign(c, "Harbor Bank · Since 1912", 0, 3.3, -c.d / 2 + 0.2, 4.6, "#1f4f8a", "#ffffff");
    plant(c, 7, -5, 1); plant(c, 7, 5, 0.9);
    // a carpet where people wait for a teller, the bank's seal in the floor by the door, the vault door and a clock
    // behind the tellers, the window numbers, a waiting corner, deposit slips and the pen on its chain at the form desk,
    // a brochure stand, an ATM, plants and lamps. (Nothing on the way round the east end of the rope and the counter.)
    const S = smalls(c);
    rug(c, 0, -1.35, 9.4, 2.5, "#8a1f2a");
    S.add(cylGeo(1.5, 1.5, 0.016, 0, 0.008, 3.0, 40), "#c9a227");
    S.add(cylGeo(1.36, 1.36, 0.02, 0, 0.01, 3.0, 40), "#1f4f8a");
    S.add(new THREE.TorusGeometry(1.08, 0.03, 4, 40).rotateX(Math.PI / 2).translate(0, 0.02, 3.0), "#c9a227");
    S.add(floorStar(0.62, 0, 0.024, 3.0), "#c9a227");
    const vx = 3.5, vy = 1.55, vz = -c.d / 2;
    const disc = (r: number, h: number, dz: number, seg = 32) => new THREE.CylinderGeometry(r, r, h, seg).rotateX(Math.PI / 2).translate(vx, vy, vz + dz);
    S.add(disc(1.12, 0.1, 0.05), "#6b7680");
    S.add(disc(0.94, 0.12, 0.12), "#aab3bb");
    S.add(new THREE.TorusGeometry(0.72, 0.03, 6, 32).translate(vx, vy, vz + 0.18), "#8a949c");
    S.add(new THREE.TorusGeometry(0.3, 0.035, 6, 20).translate(vx, vy, vz + 0.24), "#c9a227");
    for (let i = 0; i < 3; i++) S.add(boxGeo(0.62, 0.045, 0.045, 0, 0, 0).rotateZ((i * Math.PI) / 3).translate(vx, vy, vz + 0.24), "#c9a227");
    S.add(disc(0.08, 0.1, 0.24, 12), "#c9a227");
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; S.add(new THREE.CylinderGeometry(0.035, 0.035, 0.06, 6).rotateX(Math.PI / 2).translate(vx + Math.cos(a) * 0.84, vy + Math.sin(a) * 0.84, vz + 0.2), "#4a545c"); }
    for (const dy of [-0.5, 0.5]) S.add(boxGeo(0.22, 0.24, 0.14, vx - 1.12, vy + dy, vz + 0.1), "#4a545c");
    wallPanel(c, wallClock(), -3.5, 2.75, -c.d / 2 + 0.05, 0.7, 0.7);
    wallPanel(c, tellerStrip(), 0, 2.43, -3.27, 9.9, 0.26);
    [-3.3, 0, 3.3].forEach((gx, i) => {
      S.add(boxGeo(0.5, 0.32, 0.04, gx + 0.55, 1.34, -3.95), "#1d1d1d");
      S.add(boxGeo(0.06, 0.18, 0.06, gx + 0.55, 1.17, -3.98), "#1d1d1d");
      S.add(boxGeo(0.32, 0.05, 0.22, gx - 0.6, 1.105, -3.7), "#3a3d42");
      S.add(boxGeo(0.21, 0.01, 0.29, gx - 0.12, 1.085, -3.8, 0.2 * (i - 1)), "#ffffff");
    });
    sofa(c, 7.35, 2.9, "#1f4f8a", -Math.PI / 2, 2.2);
    rugS(S, 6.7, 2.9, 2.4, 3.0, "#e6dcc3", "#1f4f8a");
    S.add(boxGeo(0.6, 0.05, 1.1, 6.05, 0.42, 2.9), "#7d5a44");
    for (const [lx, lz] of [[-0.25, -0.5], [0.25, -0.5], [-0.25, 0.5], [0.25, 0.5]]) S.add(boxGeo(0.05, 0.4, 0.05, 6.05 + lx, 0.2, 2.9 + lz), "#7d5a44");
    S.add(boxGeo(0.22, 0.012, 0.3, 6.0, 0.452, 2.62, 0.3), "#c9a227");
    S.add(boxGeo(0.22, 0.012, 0.3, 6.1, 0.452, 3.15, -0.2), "#ffffff");
    c.col.addBox(6.05, 2.9, 0.6, 1.1);
    ["#ffffff", "#d8ecd8", "#f6d6d6"].forEach((col, i) => { for (let k = 0; k < 4; k++) S.add(boxGeo(0.2, 0.008, 0.28, -6.6 + i * 0.27, 1.104 + k * 0.008, 2.4), col); });
    S.add(cylGeo(0.045, 0.05, 0.04, -5.3, 1.12, 2.55, 10), "#c9a227");
    S.add(cylGeo(0.012, 0.012, 0.17, 0, 0, 0, 5).rotateZ(Math.PI / 2).rotateY(0.5).translate(-5.55, 1.115, 2.72), "#1f4f8a");
    for (let i = 0; i < 6; i++) S.add(boxGeo(0.03, 0.01, 0.01, -5.33 - i * 0.035, 1.108, 2.58 + i * 0.02, -0.5), "#c9ced6");
    S.add(boxGeo(0.4, 1.5, 0.9, -7.75, 0.75, 0.3), "#1f4f8a");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) S.add(boxGeo(0.02, 0.27, 0.22, 0, 0, 0).rotateZ(0.25).translate(-7.52, 0.6 + r * 0.38, 0.03 + k * 0.27), ["#c9a227", "#ffffff", "#8a1f2a", "#6fbf73"][(r + k) % 4]);
    c.col.addBox(-7.75, 0.3, 0.45, 0.9);
    S.add(boxGeo(0.62, 1.8, 0.9, 7.69, 0.9, -2.0), "#3a4a5e");
    S.add(boxGeo(0.04, 0.34, 0.5, 7.37, 1.36, -2.0), "#8fc3e0");
    S.add(boxGeo(0.16, 0.06, 0.42, 7.32, 1.02, -2.0), "#c9ced6");
    S.add(boxGeo(0.03, 0.24, 0.9, 7.38, 1.68, -2.0), "#c9a227");
    c.col.addBox(7.69, -2.0, 0.62, 0.9);
    plant(c, -7.2, 5.1, 1); plant(c, -7.3, -5.2, 1.1);
    lamp(c, -3.6, 0.3, 3.4); lamp(c, 3.6, 0.3, 3.4); lamp(c, 6.3, 2.9, 3.3);
    S.done();
  }, [{ npc: "aaron", x: 0, z: -4.8, rot: 0, ax: 0, az: -2.65 }], { floorKind: "stone", accent: "#1f4f8a" }),

  "post-office": () => room("post-office", 14, 11, "#d8dde6", "#eef2f8", (c) => {
    counter(c, 0, -3.4, 7, 1.1, "#2c4f8f", "#eef2f8");
    c.M.add("scale", mat("#9aa5ad"), boxGeo(0.6, 0.12, 0.5, 2.2, 1.15, -3.3));
    for (let i = 0; i < 6; i++) c.M.add("parcel", mat(["#c8a27a", "#b38b5d"][i % 2]), boxGeo(0.5 + (i % 3) * 0.15, 0.4, 0.5, -3 + (i % 3) * 0.7, 0.2 + Math.floor(i / 3) * 0.4, -5.1), true);
    c.col.addBox(-2.3, -5.1, 2.1, 0.55);
    // P.O. boxes on the west wall
    c.M.add("po-wall", mat("#8a7340"), boxGeo(0.06, 2.3, 3.6, -c.w / 2 + 0.05, 1.7, -1.63), false);
    for (let i = 0; i < 6; i++) for (let k = 0; k < 4; k++) c.M.add("po-box", mat("#c9a227"), boxGeo(0.05, 0.4, 0.45, -c.w / 2 + 0.1, 1 + k * 0.5, -3 + i * 0.55), false);
    sign(c, "UNITED STATES POSTAL SERVICE", 0, 3.3, -c.d / 2 + 0.2, 5.4, "#2c4f8f", "#ffffff");
    for (let i = -2; i <= 2; i++) c.M.add("queue-post", mat("#9aa5ad"), cylGeo(0.05, 0.08, 1, i * 1.2, 0.5, 0.6, 8));
    c.col.addBox(0, 0.6, 5, 0.3);
    // a red carpet at the counter, a blue mailbox by the door, a cart of parcels, a stamp machine, the letter sorting
    // rack behind the counter, a bench, a table for writing addresses, posters, lamps; the counter's till, envelopes and
    // a parcel on the scale. (The way round the east end of the counter stays free.)
    const S = smalls(c);
    rug(c, 0, -1.25, 6.8, 2.2, "#b8323a");
    rugS(S, 0, 3.0, 3.2, 1.6, "#2c4f8f", "#eef2f8", 0.12);
    const mx = 3.3, mz = 4.4;
    S.add(boxGeo(0.62, 0.9, 0.52, mx, 0.75, mz), "#2c4f8f");
    S.add(new THREE.CylinderGeometry(0.31, 0.31, 0.52, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(mx, 1.2, mz), "#2c4f8f");
    for (const [lx, lz] of [[-0.26, -0.2], [0.26, -0.2], [-0.26, 0.2], [0.26, 0.2]]) S.add(boxGeo(0.06, 0.3, 0.06, mx + lx, 0.15, mz + lz), "#1d2f55");
    S.add(boxGeo(0.4, 0.04, 0.03, mx, 1.12, mz + 0.27), "#1d1d1d");
    S.add(boxGeo(0.3, 0.2, 0.02, mx, 0.7, mz + 0.27), "#ffffff");
    c.col.addBox(mx, mz, 0.7, 0.6);
    const tx = -4.3, tz = 3.0;
    S.add(boxGeo(1.3, 0.06, 0.75, tx, 0.2, tz), "#3a3d42");
    for (const [wx, wz] of [[-0.5, -0.3], [0.5, -0.3], [-0.5, 0.3], [0.5, 0.3]]) S.add(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 10).rotateX(Math.PI / 2).translate(tx + wx, 0.08, tz + wz), "#1d1d1d");
    S.add(boxGeo(0.05, 0.9, 0.7, tx - 0.62, 0.65, tz), "#3a3d42");
    S.add(new THREE.CylinderGeometry(0.03, 0.03, 0.74, 6).rotateX(Math.PI / 2).translate(tx - 0.62, 1.12, tz), "#e45b4f");
    for (const [pw, ph, pd, px, py, pz, pc] of [[0.5, 0.36, 0.5, -0.28, 0.41, -0.1, "#c8a27a"], [0.44, 0.3, 0.42, 0.28, 0.38, 0.1, "#b38b5d"], [0.36, 0.26, 0.36, -0.25, 0.72, -0.06, "#d9b98c"], [0.5, 0.2, 0.3, 0.26, 0.63, 0.06, "#c8a27a"]] as [number, number, number, number, number, number, string][]) {
      S.add(boxGeo(pw, ph, pd, tx + px, py, tz + pz), pc);
      S.add(boxGeo(pw + 0.01, ph + 0.01, 0.06, tx + px, py, tz + pz), "#e8dcc0");
    }
    c.col.addBox(tx, tz, 1.4, 0.8);
    S.add(boxGeo(0.7, 1.8, 0.95, 6.62, 0.9, -1.2), "#c8323c");
    S.add(boxGeo(0.03, 0.42, 0.62, 6.26, 1.36, -1.2), "#dff3fb");
    for (let i = 0; i < 6; i++) S.add(boxGeo(0.02, 0.12, 0.1, 6.245, 1.27 + Math.floor(i / 3) * 0.17, -1.38 + (i % 3) * 0.18), ["#2c4f8f", "#f2c14e", "#6fbf73"][i % 3]);
    S.add(boxGeo(0.06, 0.24, 0.3, 6.25, 0.95, -1.2), "#3a3d42");
    S.add(boxGeo(0.06, 0.08, 0.4, 6.25, 0.55, -1.2), "#1d1d1d");
    S.add(boxGeo(0.03, 0.2, 0.95, 6.26, 1.68, -1.2), "#ffffff");
    c.col.addBox(6.62, -1.2, 0.7, 0.95);
    const rx = 2.5, rz = -c.d / 2 + 0.14;
    S.add(boxGeo(2.2, 1.4, 0.03, rx, 1.7, -c.d / 2 + 0.015), "#7a5a3c");
    for (let i = 0; i <= 4; i++) S.add(boxGeo(2.2, 0.03, 0.26, rx, 1.0 + i * 0.35, rz), "#9c7a52");
    for (let k = 0; k <= 6; k++) S.add(boxGeo(0.03, 1.4, 0.26, rx - 1.1 + k * (2.2 / 6), 1.7, rz), "#9c7a52");
    for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) {
      if ((i * 7 + k * 3) % 5 === 0) continue;
      const lh = 0.05 + ((i + k * 2) % 4) * 0.035;
      S.add(boxGeo(0.28, lh, 0.22, rx - 1.1 + (k + 0.5) * (2.2 / 6), 1.015 + i * 0.35 + lh / 2, rz + 0.02), ["#ffffff", "#f4ecd8", "#dfe8f4", "#f6e0a8"][(i + k) % 4]);
    }
    S.add(boxGeo(1.3, 0.05, 0.75, -4.0, 1.02, -0.6), "#9c7a52");
    S.add(cylGeo(0.05, 0.05, 1.0, -4.0, 0.5, -0.6, 8), "#3a3d42");
    S.add(cylGeo(0.35, 0.38, 0.05, -4.0, 0.025, -0.6, 14), "#3a3d42");
    for (let i = 0; i < 3; i++) S.add(boxGeo(0.24, 0.012, 0.16, -4.4 + i * 0.3, 1.052, -0.62, 0.15 * (i - 1)), ["#ffffff", "#f4ecd8", "#dfe8f4"][i]);
    S.add(cylGeo(0.04, 0.04, 0.1, -3.55, 1.1, -0.75, 8), "#2c4f8f");
    c.col.addBox(-4.0, -0.6, 1.3, 0.75);
    benchS(c, S, -6.45, 3.4, Math.PI / 2, 1.8, "#9c7a52");
    till(S, -1.3, 1.08, -3.5);
    for (let k = 0; k < 5; k++) S.add(boxGeo(0.24, 0.012, 0.16, -2.6, 1.087 + k * 0.012, -3.05, 0.05 * k), k % 2 ? "#f4ecd8" : "#ffffff");
    S.add(boxGeo(0.4, 0.26, 0.3, 2.2, 1.34, -3.3), "#c8a27a");
    S.add(boxGeo(0.41, 0.27, 0.06, 2.2, 1.34, -3.3), "#e8dcc0");
    S.add(boxGeo(0.16, 0.1, 0.08, 0.9, 1.13, -3.1), "#e45b4f");
    wallPanel(c, postPoster("stamps"), 4.9, 2.2, -c.d / 2 + 0.05, 1.0, 1.3);
    wallPanel(c, postPoster("postcard"), c.w / 2 - 0.03, 2.1, 1.6, 1.0, 1.3, -Math.PI / 2);
    lamp(c, -3.5, 0.6, 3.4); lamp(c, 3.5, 0.6, 3.4);
    S.done();
  }, [{ npc: "gloria", x: 0, z: -4.4, rot: 0, ax: 0, az: -2.25 }], { floorKind: "tile", accent: "#2c4f8f" }),

  hotel: () => room("hotel", 22, 16, "#b89f86", "#f3e8d8", (c) => {
    recordHandSurface(c, 0, -4.6, 7.12, 1.32, 1.08);
    const walnut = mat("#7d5a44");
    c.M.add("counter-#7d5a44", walnut, boxFaces(7, 1, 1.2, [0, 1, 2, 3, 5]).translate(0, 0.5, -4.6));
    c.M.add("counter-top-#e9d8c4", mat("#e9d8c4"), boxGeo(7.12, 0.08, 1.32, 0, 1.04, -4.6));
    c.col.addBox(0, -4.6, 7, 1.2, "counter");
    c.M.addVisual("reception-reveal", mat("#624636"), new THREE.PlaneGeometry(7, 0.86).translate(0, 0.57, -4.035));
    c.M.addVisual("reception-toe", mat("#533b2c"), new THREE.PlaneGeometry(7, 0.15).translate(0, 0.075, -4.052));
    for (const [y, h] of [[0.21, 0.14], [0.94, 0.12]]) c.M.addVisual("reception-rail", walnut, new THREE.PlaneGeometry(7, h).translate(0, y, -4));
    c.M.addVisual("reception-toe-return", walnut, new THREE.PlaneGeometry(7, 0.052).rotateX(Math.PI / 2).translate(0, 0.14, -4.026));
    for (const [x, w] of [[-3.38, 0.24], [-1.1, 0.13], [1.1, 0.13], [3.38, 0.24]]) {
      c.M.addVisual("reception-stile", walnut, new THREE.PlaneGeometry(w, 0.6).translate(x, 0.58, -4));
    }
    for (const x of [-2.2, 0, 2.2]) c.M.addVisual("reception-panel", mat("#936e50"),
      new THREE.PlaneGeometry(1.98, 0.53).translate(x, 0.58, -4.018));
    c.M.add("bell", mat("#c9a227"), new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(1.5, 1.1, -4.4));
    c.M.addVisual("key-board", mat("#624636"), boxGeo(4.66, 1.02, 0.12, 0, 2.23, -c.d / 2 + 0.06), false);
    c.M.addVisual("key-cap", mat("#624636"), boxGeo(4.76, 0.09, 0.22, 0, 2.76, -c.d / 2 + 0.094), false);
    for (let i = 0; i < 12; i++) c.M.add("key-slot", mat("#c9a227"), boxGeo(0.25, 0.30, 0.05, -2 + (i % 6) * 0.8, 2 + Math.floor(i / 6) * 0.45, -c.d / 2 + 0.13), false);
    sign(c, "Harborview Hotel · Reception", 0, 3.4, -c.d / 2 + 0.2, 5, "#8a2f3b", "#fff8e8");
    // elevators on the east wall
    for (const ez of [-3, 0]) {
      c.M.add("elevator", mat("#c0c4c8"), boxGeo(0.08, 2.6, 1.6, c.w / 2 - 0.05, 1.3, ez), false);
      c.M.add("elevator-line", mat("#8a8f94"), boxGeo(0.092, 2.592, 0.04, c.w / 2 - 0.068, 1.3, ez), false);
    }
    wallPanel(c, textTexture("Elevators", { bg: "#fff8e8", fg: "#7d5a44", w: 256, h: 64 }), c.w / 2 - 0.1, 3, -1.5, 1.6, 0.4, -Math.PI / 2);
    sofa(c, -7, 2, "#2d5d5b", Math.PI / 2); sofa(c, -4, 4.8, "#2d5d5b", Math.PI);
    table(c, -5, 2.4, { round: true, cloth: "#7d5a44", chairs: 0 });
    rug(c, -5.5, 3, 5, 4, "#8a2f3b");
    rug(c, 0, 1, 3, 9, "#b5452f");
    plant(c, -10, -6.5, 1.2); plant(c, 10, 6.5, 1); plant(c, 3.6, -5.2, 0.8);
    lamp(c, -3.65, -2, 3.2); lamp(c, -5, 3, 3.2);
    framedArt(c, 1, -7, 2.4, -c.d / 2 + 0.2, 2.2, 1.5);
    // the east half: a second seating corner by the elevators, a luggage cart, a tall plant
    sofa(c, 7.2, 4.6, "#8a2f3b", Math.PI); sofa(c, 9.4, 2.4, "#8a2f3b", -Math.PI / 2);
    table(c, 7.4, 2.6, { round: true, cloth: "#c9a27a", chairs: 0 });
    rug(c, 7.8, 3.2, 4.4, 3.6, "#2d5d5b");
    for (const [px, pz] of [[4.6, -2.6], [5.6, -2.6], [4.6, -3.6], [5.6, -3.6]] as [number, number][]) c.M.add("cart-post", mat("#c9a227"), cylGeo(0.03, 0.03, 1.7, px, 0.95, pz, 6), false);
    c.M.add("cart-base", mat("#7d5a44"), boxGeo(1.3, 0.12, 1.3, 5.1, 0.2, -3.1));
    c.M.add("cart-top", mat("#c9a227"), new THREE.TorusGeometry(0.62, 0.03, 6, 20).rotateX(Math.PI / 2).translate(5.1, 1.8, -3.1), false);
    for (const [sx, sy, sh, sc] of [[4.85, 0.55, 0.62, "#2f4a6b"], [5.35, 0.5, 0.5, "#8a2f3b"], [5.0, 1.0, 0.36, "#c4a35a"]] as [number, number, number, string][])
      c.M.add("suitcase-" + sc, mat(sc), boxGeo(0.46, sh, 0.7, sx, sy, -3.1));
    c.col.addBox(5.1, -3.1, 1.4, 1.4);
    plant(c, 10, -6.5, 1.3);
  }, [{ npc: "olivia", x: 0, z: -5.6, rot: 0, ax: 0, az: -3.4 }], { floorKind: "stone", accent: "#7d5a44", warm: true }),

  "visitor-center": () => room("visitor-center", 14, 12, "#b8c9b0", "#f1f6ec", (c) => {
    counter(c, 0, -3.3, 5, 1, "#2f6b4f", "#f4f1ea");
    for (const bx of [-5.5, -4]) shelf(c, bx, -1, 1.2, 1.8, "#9c6b43", ["#e45b4f", "#4a7bb7", "#f2c14e", "#6fbf73"], Math.PI / 2, 0.5);
    sign(c, "Welcome to Maple Harbor!", 0, 3.4, -c.d / 2 + 0.2, 5, "#2f6b4f", "#fff8e8");
    // big town map on the back wall is set by the game (uses the ground texture)
    // (clear of the welcome sign's right end, which it overlapped in the same plane: the two flickered, docs/SIGNS.md)
    c.g.userData.mapSpot = { x: 4.5, y: 2.2, z: -c.d / 2 + 0.2, w: 3.8, h: 2.6 };
    wallPanel(c, textTexture("Jazz Night · Friday 8 PM", { bg: "#2b2d6e", fg: "#ffd166", w: 512, h: 160 }), -4.5, 2.6, -c.d / 2 + 0.2, 2.6, 0.8);
    plant(c, 6, 5, 0.9); plant(c, -6, 5, 0.9);
    // a model of the town on a table over a red rug, a wall rack of brochures, a shelf of souvenirs, a postcard stand,
    // a bench, the guest book and brochures on the counter, plants and lamps. (The way round the east end of the
    // counter, under the big map, stays free.)
    const S = smalls(c);
    rug(c, -2.0, 1.5, 4.2, 3.0, "#b83a2e");
    const mx = -2.0, mz = 1.5, top = 0.86;
    S.add(boxGeo(2.1, 0.78, 1.3, mx, 0.39, mz), "#9c6b43");
    S.add(boxGeo(2.3, 0.08, 1.5, mx, 0.82, mz), "#7d5a44");
    S.add(boxGeo(2.16, 0.02, 1.36, mx, top + 0.01, mz), "#9cc98a");
    S.add(boxGeo(2.16, 0.024, 0.36, mx, top + 0.012, mz - 0.5), "#5fb0d6");
    S.add(boxGeo(2.16, 0.026, 0.07, mx, top + 0.013, mz - 0.29), "#efe3c4");
    for (const sz of [0.08, 0.42]) S.add(boxGeo(2.16, 0.028, 0.06, mx, top + 0.014, mz + sz), "#8a9096");
    for (const sx of [-0.62, 0, 0.62]) S.add(boxGeo(0.06, 0.028, 1.0, mx + sx, top + 0.014, mz + 0.18), "#8a9096");
    const houses = ["#e45b4f", "#f2c14e", "#f4f1ea", "#4a7bb7", "#e8a87c", "#8e6bb0", "#f28c28", "#d9d4c7"];
    let hi = 0;
    for (const bx of [-0.92, -0.31, 0.31]) for (const bz of [-0.12, 0.25, 0.58]) for (let k = 0; k < 2; k++) {
      const h = 0.05 + ((hi * 7) % 5) * 0.035, col = houses[hi++ % houses.length];
      S.add(boxGeo(0.16, h, 0.14, mx + bx + (k ? 0.12 : -0.08), top + 0.02 + h / 2, mz + bz), col);
      S.add(new THREE.ConeGeometry(0.12, 0.07, 4).rotateY(Math.PI / 4).translate(mx + bx + (k ? 0.12 : -0.08), top + 0.02 + h + 0.035, mz + bz), "#8a4b3a");
    }
    S.add(boxGeo(0.5, 0.03, 0.9, mx + 0.92, top + 0.015, mz + 0.22), "#6fae5a");
    for (const [ox, oz] of [[0.8, 0], [1.02, 0.18], [0.84, 0.42], [1.04, 0.56]]) S.add(new THREE.IcosahedronGeometry(0.07, 0).translate(mx + ox, top + 0.1, mz + oz), "#3f7f3a");
    S.add(cylGeo(0.035, 0.045, 0.24, mx + 0.95, top + 0.14, mz - 0.45, 8), "#ffffff");
    S.add(cylGeo(0.04, 0.04, 0.05, mx + 0.95, top + 0.28, mz - 0.45, 8), "#e45b4f");
    for (const [ox, oz] of [[-0.6, -0.55], [0.1, -0.48]]) { S.add(boxGeo(0.14, 0.03, 0.05, mx + ox, top + 0.03, mz + oz), "#ffffff"); S.add(boxGeo(0.01, 0.08, 0.05, mx + ox, top + 0.07, mz + oz), "#f4f1ea"); }
    c.col.addBox(mx, mz, 2.3, 1.5);
    const pal = ["#e45b4f", "#4a7bb7", "#f2c14e", "#6fbf73", "#ffffff", "#8e6bb0"];
    S.add(boxGeo(0.3, 1.6, 1.9, -6.84, 0.9, 2.4), "#2f6b4f");
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) S.add(boxGeo(0.02, 0.24, 0.26, 0, 0, 0).rotateZ(0.22).translate(-6.66, 0.42 + r * 0.36, 1.68 + k * 0.36), pal[(r * 2 + k) % pal.length]);
    c.col.addBox(-6.84, 2.4, 0.35, 1.9);
    const sx = 6.72, sz = 1.3;
    S.add(boxGeo(0.04, 1.9, 2.2, 6.97, 0.95, sz), "#7d5a44");
    for (const y of [0.05, 0.6, 1.15, 1.7]) S.add(boxGeo(0.46, 0.04, 2.2, sx, y, sz), "#9c6b43");
    for (const s of [-1, 1]) S.add(boxGeo(0.46, 1.9, 0.04, sx, 0.95, sz + s * 1.1), "#9c6b43");
    for (let i = 0; i < 5; i++) { // mugs
      S.add(cylGeo(0.06, 0.055, 0.13, sx - 0.05, 0.685, sz - 0.8 + i * 0.4, 10), i % 2 ? "#e45b4f" : "#ffffff");
      S.add(new THREE.TorusGeometry(0.035, 0.012, 4, 8).rotateY(Math.PI / 2).translate(sx - 0.05, 0.69, sz - 0.73 + i * 0.4), i % 2 ? "#e45b4f" : "#ffffff");
    }
    for (let i = 0; i < 4; i++) { // snow globes and little lighthouses
      S.add(cylGeo(0.07, 0.08, 0.06, sx - 0.05, 1.2, sz - 0.75 + i * 0.5, 10), "#7d5a44");
      S.add(new THREE.SphereGeometry(0.085, 10, 8).translate(sx - 0.05, 1.31, sz - 0.75 + i * 0.5), "#d8eef7");
      S.add(cylGeo(0.025, 0.04, 0.22, sx - 0.05, 1.28, sz - 0.5 + i * 0.5, 8), i % 2 ? "#e45b4f" : "#ffffff");
    }
    for (let i = 0; i < 6; i++) { // maple syrup
      S.add(cylGeo(0.045, 0.05, 0.16, sx - 0.05, 1.8, sz - 0.85 + i * 0.34, 8), "#b5651d");
      S.add(cylGeo(0.02, 0.02, 0.05, sx - 0.05, 1.905, sz - 0.85 + i * 0.34, 6), "#e45b4f");
    }
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) S.add(boxGeo(0.34, 0.045, 0.36, sx - 0.02, 0.095 + k * 0.047, sz - 0.8 + i * 0.53), ["#2f6b4f", "#e45b4f", "#4a7bb7", "#f2c14e"][(i + k) % 4]);
    c.col.addBox(sx, sz, 0.5, 2.25);
    sign(c, "Souvenirs", c.w / 2 - 0.05, 2.35, sz, 1.6, "#2f6b4f", "#fff8e8", -Math.PI / 2);
    const px = 4.6, pz = 3.6;
    S.add(cylGeo(0.3, 0.32, 0.05, px, 0.025, pz, 14), "#3a3d42");
    S.add(cylGeo(0.025, 0.025, 1.7, px, 0.88, pz, 6), "#3a3d42");
    for (let t = 0; t < 3; t++) for (let i = 0; i < 8; i++) S.add(boxGeo(0.16, 0.22, 0.01, 0, 0, 0).rotateX(-0.12).translate(0, 0, 0.17).rotateY((i / 8) * Math.PI * 2).translate(px, 0.78 + t * 0.32, pz), pal[(t * 3 + i) % pal.length]);
    c.col.addCircle(px, pz, 0.35);
    benchS(c, S, -3.9, 4.15, Math.PI, 2.2);
    S.add(boxGeo(0.5, 0.025, 0.34, -0.6, 1.095, -3.05, 0.1), "#2f6b4f");
    S.add(boxGeo(0.22, 0.01, 0.3, -0.72, 1.112, -3.05, 0.1), "#ffffff");
    S.add(boxGeo(0.22, 0.01, 0.3, -0.48, 1.112, -3.03, 0.1), "#ffffff");
    S.add(cylGeo(0.008, 0.008, 0.16, 0, 0, 0, 5).rotateZ(Math.PI / 2).rotateY(0.7).translate(-0.3, 1.12, -2.98), "#1d1d1d");
    for (let i = 0; i < 5; i++) S.add(boxGeo(0.16, 0.01, 0.24, 1.0 + i * 0.12, 1.087 + i * 0.002, -3.0 - (i % 2) * 0.05, -0.3 + i * 0.15), pal[i]);
    S.add(new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).translate(1.9, 1.08, -3.15), "#c9a227");
    sign(c, "Information", 0, 0.62, -2.79, 1.6, "#ffffff", "#2f6b4f");
    plant(c, -6.3, -5.2, 1.1); plant(c, 2.2, 4.9, 0.8);
    lamp(c, -2.0, 1.5, 3.3); lamp(c, 3.4, 0.4, 3.4);
    S.done();
  }, [{ npc: "chuck", x: 0, z: -4.2, rot: 0, ax: 0, az: -2.2 }], { floorKind: "wood", accent: "#2f6b4f" }),

  museum: () => room("museum", 26, 20, "#d7d0c4", "#f7f4ee", (c) => {
    counter(c, -7, 3.5, 4, 1, "#9c8f7a", "#f7f4ee");
    // Keep the plaque clear of the learner at the center of the counter and below the talk shot.
    wallPanel(c, textTexture("Tickets · Audio Guides", { bg: "#2b2d6e", fg: "#ffffff", w: 832, h: 384, lines: 2 }),
      -8.15, 0.55, 4.045, 1.55, 0.84).name = "museum-ticket-sign";
    for (let i = 0; i < 5; i++) framedArt(c, i + 2, -9 + i * 4.2, 2.3, -c.d / 2 + 0.2, 2.4 + (i % 2) * 0.6, 1.7);
    for (let i = 0; i < 3; i++) framedArt(c, i + 9, -c.w / 2 + 0.2, 2.3, -5 + i * 4, 2.2, 1.6, Math.PI / 2);
    // partition with the new exhibition
    // Extend the end past the cinema poster's trim so its whole frame is backed by the partition.
    c.M.add("partition", mat("#2b2d6e"), boxGeo(0.3, 3.2, 7.5, 6, 1.6, -2.75)); c.col.addBox(6, -2.75, 0.4, 7.5);
    for (let i = 0; i < 2; i++) framedArt(c, 3 * (i + 1), 6.2, 2, -5 + i * 3.5, 1.8, 1.4, Math.PI / 2);
    wallPanel(c, textTexture("The Colors of the Night", { bg: "#2b2d6e", fg: "#ffd166", w: 768, h: 128 }), 6.18, 3.5, -3, 3.4, 0.56, Math.PI / 2);
    // statue
    c.M.add("plinth", mat("#e7e1d6"), boxGeo(1.2, 0.94, 1.2, -2, 0.47, -2)); c.col.addBox(-2, -2, 1.3, 1.3);
    c.M.add("plinth-cap", mat("#978e7b"), boxGeo(1.2, 0.06, 1.2, -2, 0.97, -2));
    const coat = [[0.29, 1], [0.27, 1.19], [0.235, 1.77], [0.31, 2.27], [0.275, 2.36],
      [0.135, 2.46], [0.125, 2.57]].map(([r, y]) => new THREE.Vector2(r, y));
    const stone = mat("#c5c0ae", { flat: true });
    c.M.add("statue", stone, new THREE.LatheGeometry(coat, 6, Math.PI, 1.5 * Math.PI).translate(-2, 0, -2));
    c.M.add("statue-side", mat("#a9ad9e", { flat: true }), new THREE.LatheGeometry(coat, 2, Math.PI / 2, Math.PI / 2).translate(-2, 0, -2));
    c.M.add("statue", stone, profile([[-0.146, 0], [0.11, 0], [0.174, 0.088], [0.164, 0.143], [0.211, 0.162],
      [0.152, 0.224], [0.143, 0.341], [-0.137, 0.35], [-0.183, 0.236], [-0.18, 0.091]], 0.30)
      .rotateY(-0.46).translate(-1.973, 2.52, -2));
    c.M.add("statue-cap", mat("#a9ad9e", { flat: true }), profile([[-0.196, 0], [0.24, 0], [0.12, 0.15],
      [-0.125, 0.165], [-0.185, 0.108]], 0.34).rotateY(-0.46).translate(-1.973, 2.858, -2));
    // gift shop corner
    shelf(c, 10.5, 6, 3, 1.8, "#9c8f7a", ["#ffd166", "#2b2d6e", "#e45b4f"], Math.PI / 2, 0.5);
    sign(c, "Gift Shop", 10.5, 2.6, 7.5, 2, "#ffd166", "#2b2d6e", Math.PI);
    for (const x of [-9, -4.8, -0.6, 3.6]) c.M.add("rope-post", mat("#c9a227"), cylGeo(0.05, 0.08, 1, x, 0.5, -c.d / 2 + 1.6, 8));
    c.M.add("rope", mat("#8a1f2a"), boxGeo(12.6, 0.06, 0.06, -2.7, 0.9, -c.d / 2 + 1.6), false);
    c.col.addBox(-2.7, -c.d / 2 + 1.6, 12.6, 0.3);
    lamp(c, -6, -6); lamp(c, 0, -6); lamp(c, 6, 3);
    // (16 Nov 2026) benches in front of the paintings, a carpet under the statue and one at the door, sculptures on
    // plinths in the new exhibition, a ship model from the harbor's past, postcards at the gift shop, plants, two
    // more paintings on the east wall
    const S = smalls(c);
    // Ben's shared museum and cinema ticket desk: a side cabinet, card reader and a stack of tickets.
    S.add(boxGeo(0.8, 0.95, 0.55, -8.5, 0.475, 2.78), "#9c8f7a");
    S.add(boxGeo(0.86, 0.07, 0.57, -8.5, 0.985, 2.76), "#f7f4ee");
    c.col.addBox(-8.5, 2.78, 0.86, 0.57, "counter");
    S.add(boxGeo(3.54, 0.72, 0.035, -7, 0.53, 4.01), "#81745f");
    S.add(boxGeo(3.41, 0.6, 0.045, -7, 0.53, 4.02), "#9c8f7a");
    S.add(boxGeo(0.25, 0.065, 0.34, -6.18, 1.11, 3.72), "#252741");
    S.add(boxGeo(0.16, 0.008, 0.1, -6.18, 1.146, 3.65), "#a7b8b9");
    S.add(boxGeo(0.16, 0.008, 0.09, -6.18, 1.146, 3.78), "#9c8f7a");
    S.add(boxGeo(0.36, 0.025, 0.21, -7.78, 1.09, 3.58), "#b28b48");
    S.add(boxGeo(0.32, 0.022, 0.17, -7.76, 1.11, 3.57, 0.09), "#f6edd4");
    S.add(boxGeo(0.22, 0.004, 0.015, -7.76, 1.123, 3.57, 0.09), "#943e45");
    // The theater faces the unused west side of the exhibition partition.
    seatRowS(c, S, CINEMA_SEAT.x, CINEMA_SEAT.z, CINEMA_SEAT.heading, 3, "#943e45");
    const screen = CINEMA_SCREEN_FRAME;
    S.add(boxGeo(screen.w, screen.h, screen.d, screen.x, screen.y, screen.z), "#252741");
    S.add(boxGeo(0.04, 1.91, 3.41, 5.72, 1.88, -3), "#f6edd4");
    S.add(boxGeo(0.08, 0.06, 3.48, 5.70, 0.79, -3), "#b28b48");
    sign(c, CINEMA_TITLE.en, 5.69, 1.88, -3, 2.8, "#f6edd4", "#252741", -Math.PI / 2);
    rugS(S, -2, -2, 4.6, 4.6, "#7d2a35", "#c9a227", 0.16);
    rugS(S, 0, 7.4, 3.2, 3.6, "#2b2d6e", "#c9a227", 0.14);
    rugS(S, 9.6, 6.1, 3.4, 3.6, "#e8dcb4", "#2b2d6e", 0.12);
    for (const bx of [-9, 1.3]) {
      S.add(boxGeo(2.2, 0.14, 0.6, bx, 0.43, -5.3), "#3a3d42");
      for (const s of [-1, 1]) S.add(boxGeo(0.08, 0.36, 0.5, bx + s * 0.9, 0.18, -5.3), "#9c8f7a");
      c.col.addBox(bx, -5.3, 2.2, 0.6);
    }
    S.add(boxGeo(0.9, 1.0, 0.9, 9.6, 0.5, -6.3), "#e7e1d6"); c.col.addBox(9.6, -6.3, 1.0, 1.0);
    S.add(new THREE.TorusGeometry(0.4, 0.12, 6, 14).translate(9.6, 1.5, -6.3), "#c9a227");
    S.add(new THREE.SphereGeometry(0.17, 10, 8).translate(9.6, 1.5, -6.3), "#2b2d6e");
    S.add(boxGeo(0.9, 1.0, 0.9, 11.2, 0.5, -2.2), "#e7e1d6"); c.col.addBox(11.2, -2.2, 1.0, 1.0);
    S.add(cylGeo(0.13, 0.26, 0.55, 11.2, 1.28, -2.2, 12), "#2b2d6e"); S.add(cylGeo(0.18, 0.1, 0.2, 11.2, 1.65, -2.2, 12), "#2b2d6e");
    S.add(cylGeo(0.27, 0.27, 0.05, 11.2, 1.2, -2.2, 12), "#ffd166");
    {
      // the schooner on its table by the west wall
      const tx = -11.2, tz = 7.4;
      S.add(boxGeo(1.0, 0.86, 2.0, tx, 0.43, tz), "#9c8f7a"); S.add(boxGeo(1.08, 0.05, 2.08, tx, 0.88, tz), "#5a4636");
      S.add(boxGeo(0.26, 0.16, 1.2, tx, 1.02, tz), "#3b2a20"); S.add(boxGeo(0.2, 0.04, 1.3, tx, 1.11, tz), "#c9a27a");
      for (const [mz, mh] of [[-0.3, 0.95], [0.25, 0.8]] as [number, number][]) {
        S.add(cylGeo(0.012, 0.012, mh, tx, 1.12 + mh / 2, tz + mz, 4), "#5a4636");
        S.add(boxGeo(0.02, mh * 0.72, 0.42, tx, 1.2 + mh / 2, tz + mz + 0.16), "#f6ecd9");
      }
      c.col.addBox(tx, tz, 1.1, 2.1);
    }
    {
      // a spinner of postcards
      const px = 8.3, pz = 6.9;
      S.add(cylGeo(0.22, 0.24, 0.05, px, 0.025, pz, 12), "#3a3d42"); S.add(cylGeo(0.025, 0.025, 1.6, px, 0.8, pz, 6), "#3a3d42");
      for (let t = 0; t < 3; t++) for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + t * 0.4; S.add(boxGeo(0.02, 0.2, 0.15, 0.2, 0, 0).rotateY(a).translate(px, 0.75 + t * 0.3, pz), ["#ffd166", "#e45b4f", "#4a7bb7", "#6fbf73", "#f6ecd9", "#2b2d6e"][(k + t) % 6]); }
      c.col.addCircle(px, pz, 0.34);
    }
    S.done();
    plant(c, -12, 9, 1.1); plant(c, 12.1, 9.1, 1.1);
    framedArt(c, 14, c.w / 2 - 0.2, 2.2, -5.2, 2.0, 1.5, -Math.PI / 2);
    framedArt(c, 16, c.w / 2 - 0.2, 2.2, -1.6, 1.6, 1.3, -Math.PI / 2);
    lamp(c, 9.6, -4.2);
  }, [{ npc: "ben", x: -7, z: 2.5, rot: 0, ax: -7, az: 4.6 }, { npc: "harold", x: 2.5, z: -6.5, rot: 0.4 }], { floorKind: "stone", accent: "#9c8f7a" }),

  station: () => room("station", 26, 18, "#c8b8a0", "#efe3d0", (c) => {
    counter(c, -6, -6, 6, 1.1, "#8a6249", "#7a2e2e");
    const paneWidth = 2.575;
    for (const side of [-1, 1]) c.M.add("ticket-glass", mat("#dff3fb", { transparent: 0.3 }),
      boxGeo(paneWidth, 1.3, 0.05, -6 + side * (0.325 + paneWidth / 2), 1.75, -5.5), false);
    sign(c, "TICKETS", -6, 3.4, -c.d / 2 + 0.2, 3, "#7a2e2e", "#fff8e8");
    const board = document.createElement("canvas"); board.width = 1024; board.height = 512;
    const x = board.getContext("2d")!;
    x.fillStyle = "#101418"; x.fillRect(0, 0, 1024, 512);
    x.fillStyle = "#ffd166"; x.font = "800 48px monospace"; x.fillText("DEPARTURES", 30, 64);
    x.font = "600 40px monospace";
    [["7:15", "SEASIDE", "TRACK 4", "DELAYED"], ["8:05", "PORTLAND", "TRACK 2", "ON TIME"], ["9:10", "SEASIDE", "TRACK 4", "ON TIME"], ["9:40", "BOSTON", "TRACK 1", "ON TIME"], ["10:25", "SEASIDE", "TRACK 3", "ON TIME"]].forEach((row, i) => {
      x.fillStyle = row[3] === "DELAYED" ? "#ff7b72" : "#e6edf3";
      x.fillText(row.join("   "), 30, 140 + i * 72);
    });
    const bt = new THREE.CanvasTexture(board); bt.colorSpace = THREE.SRGBColorSpace;
    wallPanel(c, bt, 4, 3, -c.d / 2 + 0.2, 6, 3);
    for (const [bx, bz] of [[-5, 1], [-1, 1], [3, 1], [-5, 4], [3, 4]]) {
      c.M.add("bench", mat("#9c6b43"), boxGeo(3, 0.1, 0.6, bx, 0.5, bz));
      c.M.add("bench", mat("#9c6b43"), boxGeo(3, 0.5, 0.08, bx, 0.8, bz - 0.28));
      for (const foot of [-1.08, 1.08]) {
        c.M.addVisual("bench-trestle", mat("#485358"),
          profile([[-0.22, 0], [0.22, 0], [0.14, 0.45], [-0.14, 0.45]], 0.12).rotateY(-Math.PI / 2).translate(bx + foot, 0, bz));
      }
      c.M.addVisual("bench-slat", mat("#6f4937"), new THREE.PlaneGeometry(2.94, 0.03).translate(bx, 0.8, bz - 0.239));
      c.M.addVisual("bench-edge", mat("#ac8058"), new THREE.PlaneGeometry(3, 0.09).translate(bx, 0.502, bz + 0.301));
      c.col.addBox(bx, bz, 3.1, 0.7);
    }
    // bus bay on the east side
    const west = -Math.PI / 2, busPaint = mat("#3d6fb5", { flat: true });
    const { x: busX, z: busZ, width: busWidth, length: busLength } = STATION_BUS;
    c.M.add("bus", busPaint, boxGeo(busWidth, 2.28, busLength, busX, 1.96, busZ));
    // Along the flank, each cutout rises into the skirt over its wheel.
    const skirt: [number, number][] = [[-6, 0.84], [-6, 0.43]];
    for (const wz of [-5.25, -1.58]) {
      skirt.push([wz - 0.46, 0.43], [wz - 0.35, 0.72], [wz - 0.15, 0.825],
        [wz + 0.15, 0.825], [wz + 0.35, 0.72], [wz + 0.46, 0.43]);
      c.M.addVisual("bus-tread", mat("#293039"), new THREE.CylinderGeometry(0.4, 0.4, 0.23, 10, 1, true)
        .rotateZ(Math.PI / 2).translate(10.006, 0.402, wz));
      c.M.addVisual("bus-tyre", mat("#293039"), new THREE.CircleGeometry(0.4, 10).rotateY(west).translate(9.89, 0.402, wz));
      c.M.addVisual("bus-hub", mat("#a6afb5"), new THREE.CircleGeometry(0.16, 8).rotateY(west).translate(9.884, 0.402, wz));
    }
    skirt.push([-1.04, 0.43], [-1.04, 0.84]);
    c.M.addVisual("bus-skirt", busPaint, profile(skirt).rotateY(west).translate(9.9, 0, 0));
    c.M.addVisual("bus-valance", busPaint, boxFaces(3, 0.41, 4.96, [0, 4, 5]).translate(11.4, 0.635, -3.52));
    const glazing = mat("#9ccbe6", { emissive: "#1b3a4c" });
    for (const wz of [-5.53, -4.71, -3.89]) c.M.addVisual("bus-win", glazing,
      new THREE.PlaneGeometry(0.72, 0.87).rotateY(west).translate(9.896, 2.2, wz), false);
    c.M.addVisual("bus-win", glazing, profile([[-1.31, -0.46], [1.31, -0.46], [1.23, 0.48], [-1.23, 0.48]]).translate(11.4, 2.22, -1.037), false);
    const doorZ = -2.85;
    c.M.addVisual("bus-door", mat("#293039"), new THREE.PlaneGeometry(1.2, 2.13).rotateY(west).translate(9.883, 1.5, doorZ), false);
    c.M.addVisual("bus-win", glazing, new THREE.PlaneGeometry(0.84, 0.83).rotateY(west).translate(9.878, 2.08, doorZ), false);
    for (const x of [10.52, 12.28]) c.M.addVisual("bus-bumper", mat("#ede4cf"), boxGeo(1.2, 0.17, 0.11, x, 0.51, -1.055));
    c.M.addVisual("bus-bumper", mat("#ede4cf"), boxGeo(2.86, 0.19, 0.18, 11.4, 0.78, -6.035));
    c.M.addVisual("bus-step", mat("#a6afb5"), boxFaces(0.25, 0.08, 1.15, [1, 2, 4, 5]).translate(9.995, 0.4, doorZ));
    c.col.addBox(11.4, -3.5, 3.2, 5.2);
    sign(c, "BUS 12 · DOWNTOWN", 11.4, 3.4, -0.95, 3, "#3d6fb5", "#ffffff");
    for (const lx of [-8, -3, 0, 7]) lamp(c, lx, 0, 3.3);
    // a red runner between the rows of benches, ticket machines and the station clock on the back wall, a drinks
    // machine, a newsstand by the door, travellers' bags on the benches, a suitcase, trash cans, two big plants.
    // (The ways round the west end of the ticket counter and over to the bus stay free.)
    const S = smalls(c);
    stationPhone(c, S);
    S.add(new THREE.PlaneGeometry(6.12, 0.05).translate(-6, 1.047, -5.388), "#dfc6a3");
    ticketWell(S, -6, 1.08, -6);
    rugS(S, -1, 2.5, 12.6, 1.5, "#7a2e2e", "#c9a227", 0.1);
    for (const tx of [-1.55, -0.35]) {
      S.add(boxGeo(0.9, 1.75, 0.6, tx, 0.875, -8.68), "#7a2e2e");
      S.add(boxGeo(0.5, 0.36, 0.02, tx, 1.3, -8.37), "#8fc3e0");
      S.add(boxGeo(0.4, 0.2, 0.05, tx, 0.95, -8.36), "#3a3d42");
      S.add(boxGeo(0.3, 0.06, 0.06, tx, 0.62, -8.36), "#1d1d1d");
      S.add(boxGeo(0.9, 0.16, 0.02, tx, 1.64, -8.37), "#fff8e8");
    }
    c.col.addBox(-0.95, -8.68, 2.2, 0.6);
    wallPanel(c, wallClock(), -0.95, 2.85, -c.d / 2 + 0.05, 0.8, 0.8);
    S.add(boxGeo(1.0, 1.9, 0.75, 7.9, 0.95, -8.55), "#2e6db5");
    S.add(boxGeo(0.66, 1.2, 0.02, 7.78, 1.15, -8.17), "#dff3fb");
    for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) S.add(cylGeo(0.045, 0.045, 0.16, 7.55 + k * 0.15, 0.7 + r * 0.29, -8.24, 8), ["#e45b4f", "#f2c14e", "#6fbf73", "#f28c28"][(r + k) % 4]);
    S.add(boxGeo(0.14, 0.4, 0.03, 8.27, 1.2, -8.17), "#3a3d42");
    S.add(boxGeo(0.6, 0.14, 0.03, 7.78, 0.3, -8.17), "#1d1d1d");
    c.col.addBox(7.9, -8.55, 1.0, 0.75);
    const kx = -11.0, kz = 6.2;
    S.add(boxGeo(2.0, 1.0, 0.9, kx, 0.5, kz), "#2f6b4f");
    S.add(boxGeo(2.1, 0.06, 1.0, kx, 1.03, kz), "#f4f1ea");
    S.add(boxGeo(2.0, 1.3, 0.1, kx, 1.7, kz - 0.42), "#2f6b4f");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) S.add(boxGeo(0.24, 0.3, 0.02, 0, 0, 0).rotateX(-0.15).translate(kx - 0.78 + k * 0.31, 1.25 + r * 0.38, kz - 0.35), ["#e45b4f", "#f2c14e", "#4a7bb7", "#ffffff", "#8e6bb0", "#6fbf73"][(r * 2 + k) % 6]);
    for (let k = 0; k < 4; k++) S.add(boxGeo(0.34, 0.03, 0.26, kx - 0.6 + k * 0.4, 1.075, kz + 0.2, 0.1 * (k - 1.5)), k % 2 ? "#f4f1ea" : "#d9d4c7");
    for (const s of [-1, 1]) S.add(cylGeo(0.03, 0.03, 1.5, kx + s * 1.0, 1.8, kz + 0.42, 6), "#3a3d42");
    for (let i = 0; i < 5; i++) S.add(boxGeo(0.44, 0.07, 1.1, kx - 0.88 + i * 0.44, 2.58, kz, 0), i % 2 ? "#ffffff" : "#c8323c");
    c.col.addBox(kx, kz, 2.1, 1.0);
    S.add(boxGeo(0.5, 0.35, 0.3, -1.6, 0.73, 1.05), "#4a7bb7");
    S.add(boxGeo(0.4, 0.1, 0.06, -1.6, 0.68, 1.22), "#2b4f7a");
    S.add(boxGeo(0.8, 0.22, 0.5, 3.6, 0.66, 4.05), "#3d3d46");
    S.add(new THREE.CapsuleGeometry(0.17, 0.5, 3, 8).rotateZ(Math.PI / 2).translate(-4.2, 0.72, 4.05), "#8e6bb0");
    S.add(boxGeo(0.46, 0.68, 0.26, -6.9, 0.4, 4.0), "#e45b4f");
    S.add(boxGeo(0.2, 0.06, 0.04, -6.9, 0.98, 4.0), "#3a3d42");
    for (const s of [-1, 1]) S.add(boxGeo(0.02, 0.28, 0.02, -6.9 + s * 0.09, 0.84, 4.0), "#3a3d42");
    c.col.addBox(-6.9, 4.0, 0.5, 0.3);
    for (const [bx, bz] of [[5.0, 1.0], [-7.0, 5.2]]) { S.add(cylGeo(0.24, 0.22, 0.75, bx, 0.375, bz, 12), "#5a646e"); S.add(cylGeo(0.26, 0.26, 0.05, bx, 0.77, bz, 12), "#3a3d42"); c.col.addCircle(bx, bz, 0.26); }
    plant(c, -12.1, 8.1, 1.2); plant(c, 12.1, 8.1, 1.2);
    S.done();
  }, [{ npc: "walter", x: -6, z: -7, rot: 0, ax: -6, az: -4.85 }, { npc: "denise", x: 9, z: -2.15, rot: -Math.PI / 2 }], { floorKind: "stone", accent: "#7a2e2e" }),

  airport: () => room("airport", 44, 26, "#d7dde3", "#f2f5f8", (c) => {
    // arrivals (west): passport booths, carousel, baggage desk
    for (const bx of [-16, -12]) {
      c.M.add("booth", mat("#2b5d8a"), boxGeo(2.2, 1.2, 1.4, bx, 0.6, -7.5));
      // The pane seats inside the jambs and rails, with its front face recessed behind the frame.
      c.M.add("booth-glass", mat("#dff3fb", { transparent: 0.35 }), boxGeo(2.116, 0.92, 0.04, bx, 1.7, -6.8), false);
      const outer = bx === -16 ? -1 : 1;
      for (const side of [-1, 1]) c.M.addVisual("booth-jamb", mat(side === outer ? "#536d80" : "#aebfc4"),
        boxFaces(0.05, 0.9, 0.066, [0, 1, 4]).translate(bx + side * 1.075, 1.7, -6.799), false);
      c.M.addVisual("booth-rail", mat("#536d80"), boxFaces(2.2, 0.05, 0.066, [2, 3, 4]).translate(bx, 2.175, -6.799), false);
      c.M.addVisual("booth-sill", mat("#aebfc4"), boxFaces(2.2, 0.05, 0.10, [2, 4]).translate(bx, 1.225, -6.8), false);
      c.M.addVisual("booth-slot", mat("#253643"), new THREE.PlaneGeometry(0.66, 0.075).translate(bx, 1.12, -6.795), false);
      c.col.addBox(bx, -7.5, 2.2, 1.4);
    }
    sign(c, "Passport Control · U.S. Citizens | All Passports", -14, 3.8, -c.d / 2 + 0.2, 7, "#2b5d8a", "#ffffff");
    // baggage carousel
    c.M.add("carousel", mat("#5a646e"), boxGeo(8, 0.7, 2.2, -14, 0.35, 2.5));
    c.M.add("carousel-belt", mat("#2b2f33"), boxGeo(8.2, 0.05, 2.4, -14, 0.72, 2.5), false);
    for (let i = 0; i < 5; i++) c.M.add("suitcase-" + i, mat(["#e45b4f", "#4a7bb7", "#3d3d46", "#6fbf73", "#f2c14e"][i]), boxGeo(0.7, 0.45, 0.5, -17 + i * 1.5, 0.95, 2.1 + (i % 2) * 0.8));
    c.col.addBox(-14, 2.5, 8.2, 2.4);
    sign(c, "Baggage Claim · Flight 223", -14, 2.6, 4.2, 3.6, "#2b5d8a", "#ffffff");
    counter(c, -4, -8.2, 4, 1, "#e05a47", "#f2f5f8");
    sign(c, "Baggage Services", -4, 3.1, -c.d / 2 + 0.2, 3.2, "#e05a47", "#ffffff");
    // departures (east): check-in, security, gate
    counter(c, 6, -8.2, 6, 1, "#1d3f73", "#f2f5f8");
    sign(c, "Check-in · Harbor Air", 6, 3.1, -c.d / 2 + 0.2, 4, "#1d3f73", "#ffffff");
    c.M.add("scale", mat("#9aa5ad"), boxGeo(1, 0.2, 0.8, 8.6, 0.1, -7.2));
    // security
    c.M.add("arch", mat("#c0c4c8"), boxGeo(0.25, 2.4, 1, 13.2, 1.2, -1));
    c.M.add("arch", mat("#c0c4c8"), boxGeo(0.25, 2.4, 1, 14.8, 1.2, -1));
    c.M.add("arch", mat("#c0c4c8"), boxGeo(1.85, 0.3, 1, 14, 2.4, -1));
    c.M.add("conveyor", mat("#3a3f45"), boxGeo(1, 0.9, 5, 11.6, 0.45, -1)); c.col.addBox(11.6, -1, 1, 5, "counter");
    c.M.add("bin", mat("#8a939b"), boxGeo(0.7, 0.2, 0.5, 11.6, 1.0, -2.5));
    c.col.addBox(13.2, -1, 0.3, 1, "counter"); c.col.addBox(14.8, -1, 0.3, 1, "counter");
    sign(c, "Security", 14, 3.6, -c.d / 2 + 0.2, 2.6, "#34495e", "#ffffff");
    // gate
    counter(c, 18.5, -8.4, 3, 0.9, "#1d3f73", "#f2f5f8");
    sign(c, "Gate 8 · Flight 223 to Boston", 18.5, 3.1, -c.d / 2 + 0.2, 4.4, "#1d3f73", "#ffd166");
    for (const [sx, sz] of [[17, 1], [20, 1], [17, 4], [20, 4]]) {
      c.M.add("seats", mat("#2b5d8a"), boxGeo(2.4, 0.45, 0.6, sx, 0.45, sz));
      c.M.add("seats", mat("#2b5d8a"), boxGeo(2.4, 0.6, 0.1, sx, 0.85, sz - 0.3));
      c.col.addBox(sx, sz, 2.5, 0.7);
    }
    // windows with a plane outside
    for (const wx of [-18, -8, 2, 12, 20]) windowBack(c, wx, 5, 2.4, 2.1, "#bfe3f7");
    c.M.add("partition", mat("#31527a"), boxGeo(0.3, 0.75, 6, 1, 0.375, 3)); c.col.addBox(1, 3, 0.4, 6);
    for (const [pz, height] of [[0.17, 2.15], [5.91, 2.56]]) {
      c.M.addVisual("partition-frame", mat("#98a4b0"), boxGeo(0.13, height, 0.16, 1, 0.75 + height / 2, pz));
    }
    c.M.addVisual("partition-rail", mat("#98a4b0"), boxGeo(0.11, 0.08, 5.9, 1, 2.86, 3.02));
    c.M.addVisual("partition-header", mat("#1d3f73"), boxGeo(3.4, 0.85, 0.22, 1, 3.325, 6.09));
    sign(c, "← Arrivals · Departures →", 1, 3.325, 6.2, 3.4, "#ffd166", "#1d3f73", 0);
    plant(c, -20.5, 11, 1.2); plant(c, 20.5, 11, 1.2); plant(c, -1, -11.5, 1);
    for (let i = 0; i < 6; i++) lamp(c, -18 + i * 7, -2, 3.6);
    // (16 Nov 2026) the hall furnished, where it was a tiled box: carpets where people queue and wait, a paved
    // concourse from the door with the town's leaf inlaid, queue barriers at passport control and check-in (the ways
    // to Diaz, Priya, Kevin, Grant and Nina stay open), rows of seats, luggage carts, a coffee stand with two tables,
    // planters at the door, the flag, a welcome on the west wall. All but the mural and the stand's name in one mesh.
    const S = smalls(c);
    rugS(S, -14, -4.6, 9.6, 4.4, "#31527a", "#8fa9c4", 0.18);
    rugS(S, -14, 2.5, 11, 5.4, "#c3cad2", "#98a4b0", 0.16);
    rugS(S, 6, -5.5, 6.6, 3.4, "#23406b", "#8fa9c4", 0.18);
    rugS(S, 18.6, 2.4, 6.4, 7.6, "#2f6f86", "#9cc4d0", 0.18);
    rugS(S, 0, 9.3, 30, 2.4, "#cdd5dc", "#a7b2bd", 0.12);
    // (the town's leaf in gold on harbor blue; a red one on white would be Canada's)
    S.add(cylGeo(1.7, 1.7, 0.012, 0, 0.018, 9.3, 28), "#c9a227");
    S.add(cylGeo(1.5, 1.5, 0.012, 0, 0.022, 9.3, 28), "#1d3f73");
    S.add(leafShape().scale(2.2, 2.2, 2.2).rotateX(-Math.PI / 2).translate(0, 0.033, 9.3), "#f2b440");
    for (const sx of [-17.3, -15.1, -12.9, -10.7]) stanchionS(c, S, sx, -6.1, -3.3);
    for (const lx of [-16.2, -14, -11.8]) S.add(boxGeo(1.9, 0.012, 0.14, lx, 0.027, -6.2), "#f2c14e");
    stanchionS(c, S, 4.7, -6.5, -3.9); stanchionS(c, S, 8.4, -6.5, -3.9);
    till(S, 4.6, 1.08, -8.3); till(S, 7.4, 1.08, -8.3); till(S, -4.9, 1.08, -8.3);
    S.add(boxGeo(7.4, 0.3, 0.24, -14, 0.87, 2.5), "#8a939b"); // the carousel's spine
    // arrivals: two rows of seats back to back, carts by the wall and one loaded, bags waiting
    seatRowS(c, S, -14, 6.55, Math.PI, 5); seatRowS(c, S, -14, 7.25, 0, 5);
    seatRowS(c, S, -8.6, 6.55, Math.PI, 5); seatRowS(c, S, -8.6, 7.25, 0, 5);
    for (let i = 0; i < 3; i++) cartS(S, -20.6 + i * 0.42, 6.4, Math.PI / 2);
    c.col.addBox(-20.2, 6.4, 1.8, 0.8);
    cartS(S, -6.6, 4.3, 0.5, ["#3d3d46", "#e45b4f", "#f2c14e"]); c.col.addCircle(-6.6, 4.3, 0.5);
    suitcaseS(S, -11.4, 7.75, 0.3, "#6fbf73"); suitcaseS(S, -16.3, 5.95, -0.2, "#4a7bb7", 0.5); suitcaseS(S, 21.0, -0.6, 0.4, "#e45b4f");
    // the door: planters each side of the way in
    planterS(c, S, -4.4, 11.9, 3.0, 0.7); planterS(c, S, 4.4, 11.9, 3.0, 0.7);
    // departures: the coffee stand by the gate's seats (its counter to the south, where the concourse is)
    {
      const kx = 17.8, kz = 9.9;
      S.add(boxGeo(3.2, 1.0, 0.85, kx, 0.5, kz), "#1f6f78"); S.add(boxGeo(3.36, 0.06, 1.0, kx, 1.03, kz), "#c9a27a");
      S.add(boxGeo(3.22, 0.16, 0.87, kx, 0.08, kz), "#17555c");
      S.add(boxGeo(0.62, 0.44, 0.42, kx - 1.0, 1.28, kz - 0.12), "#c9cfd4"); S.add(boxGeo(0.5, 0.1, 0.3, kx - 1.0, 1.55, kz - 0.12), "#3a3d42");
      for (let i = 0; i < 3; i++) S.add(cylGeo(0.045, 0.035, 0.12 + i * 0.03, kx - 0.4 + i * 0.13, 1.12 + i * 0.015, kz + 0.2, 8), "#ffffff");
      S.add(boxGeo(0.95, 0.34, 0.5, kx + 0.8, 1.23, kz), "#dff3fb");
      for (let i = 0; i < 4; i++) S.add(boxGeo(0.16, 0.08, 0.2, kx + 0.47 + i * 0.22, 1.12, kz + 0.02), ["#d9a066", "#b8763a", "#e8c07a", "#8a4b3a"][i]);
      for (const s of [-1, 1]) S.add(cylGeo(0.035, 0.035, 2.9, kx + s * 1.5, 1.45, kz - 0.55, 6), "#3a3d42");
      c.col.addBox(kx, kz - 0.1, 3.3, 1.2, "counter");
      sign(c, "Harbor Coffee", kx, 2.62, kz - 0.5, 2.9, "#1f6f78", "#fff8e8");
    }
    table(c, 12.6, 9.5, { round: true, chairs: 2, cloth: "#f2efe8", chairColor: "#2b5d8a", from: 0 });
    table(c, 9.2, 10.0, { round: true, chairs: 2, cloth: "#f2efe8", chairColor: "#2b5d8a", from: 0 });
    // the flag by passport control
    S.add(cylGeo(0.03, 0.03, 2.9, -20.7, 1.45, -11.9, 6), "#c9a227"); S.add(cylGeo(0.14, 0.16, 0.06, -20.7, 0.03, -11.9, 10), "#c9a227");
    for (let i = 0; i < 7; i++) S.add(boxGeo(1.1, 0.09, 0.02, -20.12, 2.76 - i * 0.09, -11.9), i % 2 ? "#ffffff" : "#b22234");
    S.add(boxGeo(0.46, 0.36, 0.03, -20.44, 2.625, -11.9), "#3c3b6e");
    S.done();
    wallPanel(c, welcomeMural(), -c.w / 2 + 0.02, 2.35, 5.2, 9, 2.8, Math.PI / 2);
  }, [
    { npc: "diaz", x: -14, z: -8.7, rot: 0 },
    { npc: "priya", x: -4, z: -9.3, rot: 0, ax: -4, az: -7.1 },
    { npc: "kevin", x: 6, z: -9.3, rot: 0, ax: 6, az: -7.1 },
    { npc: "grant", x: 15.8, z: 0.4, rot: -Math.PI / 2 },
    { npc: "nina", x: 18.5, z: -9.4, rot: 0, ax: 18.5, az: -7.35 },
  ], { floorKind: "tile", accent: "#2b5d8a" }),

  "car-rental": () => room("car-rental", 14, 10, "#dfe7e3", "#f1f8f5", (c) => {
    counter(c, 0, -2.8, 5, 1, "#1f8a70", "#f4f4f4");
    wallPanel(c, textTexture("Harbor Car Rental · Keys", { bg: "#1f8a70", fg: "#ffffff", w: 768, h: 128 }), 0, 3.3, -c.d / 2 + 0.2, 4.4, 0.72);
    const cabinetZ = -c.d / 2;
    c.M.addVisual("key-cabinet", mat("#326457"), boxGeo(3.68, 0.73, 0.16, 0, 2.28, cabinetZ + 0.08), false);
    c.M.addVisual("key-ledge", mat("#264c43"), boxFaces(3.74, 0.055, 0.23, [0, 1, 2, 4]).translate(0, 1.94, cabinetZ + 0.117), false);
    for (let i = 0; i < 8; i++) {
      const kx = -1.47 + i * 0.42, z = cabinetZ + 0.183, turn = i % 2 ? 0.12 : -0.10;
      const place = (g: THREE.BufferGeometry) => g.rotateZ(turn).translate(kx, 2.33, z);
      c.M.addVisual("key-bow", mat("#c9a227"), place(new THREE.RingGeometry(0.036, 0.081, 6)), false);
      c.M.addVisual("key-blade", mat("#c9a227"), place(profile([[-0.027, -0.063], [-0.027, -0.225], [0.017, -0.225],
        [0.035, -0.19], [0.019, -0.159], [0.035, -0.132], [0.029, -0.063]])), false);
      c.M.addVisual("key-fob", mat(i % 2 ? "#84b5a8" : "#eee6d6"), place(profile([[0.033, 0.057], [0.10, 0.081],
        [0.149, 0.047], [0.157, -0.05], [0.109, -0.071], [0.057, -0.039]]).translate(0, 0, 0.006)), false);
    }
    for (const side of [-1, 1]) wallPanel(c, rentalCarPoster(side > 0), side * 4.5, 2.4, cabinetZ + 0.2, 1.8, 1.8);
    sofa(c, -4.5, 2.5, "#1f8a70", 0, 2);
    plant(c, 5.8, 3.6, 0.9);
    // a model car on a stand, chairs at the counter, the counter's computer, a coffee table, a water cooler, the town map
    const S = smalls(c);
    S.add(cylGeo(0.55, 0.6, 0.75, 4.2, 0.375, 1.0, 20), "#e3f2ec");
    S.add(cylGeo(0.58, 0.58, 0.04, 4.2, 0.77, 1.0, 20), "#1f8a70");
    for (const [g, col] of carParts("#e45b4f")) S.add(g.scale(0.24, 0.24, 0.24).rotateY(0.6).translate(4.2, 0.79, 1.0), col);
    c.col.addCircle(4.2, 1.0, 0.65);
    for (const sx of [-0.85, 0.85]) { seat(c, sx, -1.75, Math.PI, "#1f8a70"); c.col.addCircle(sx, -1.75, 0.3); }
    S.add(boxGeo(0.6, 0.38, 0.04, 1.2, 1.38, -3.0), "#1d1d1d");
    S.add(boxGeo(0.06, 0.25, 0.06, 1.2, 1.17, -3.0), "#1d1d1d");
    S.add(boxGeo(0.44, 0.02, 0.14, 1.2, 1.09, -3.3), "#2b2f33");
    for (let i = 0; i < 3; i++) S.add(boxGeo(0.22, 0.012, 0.3, -1.4 + i * 0.26, 1.09, -2.6, 0.1 * i), ["#1f8a70", "#ffffff", "#e8c547"][i]);
    rug(c, -4.5, 3.2, 3.4, 2.6, "#8fcbb8");
    sofa(c, -2.4, 3.6, "#e8c547", -Math.PI / 2, 1.0);
    S.add(boxGeo(0.7, 1.3, 0.3, 2.6, 0.65, 4.3), "#f4f4f4");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 3; k++) S.add(boxGeo(0.16, 0.24, 0.02, 0, 0, 0).rotateX(-0.2).translate(2.38 + k * 0.22, 0.45 + r * 0.36, 4.12), ["#1f8a70", "#e45b4f", "#4a7bb7", "#e8c547"][(r + k) % 4]);
    c.col.addBox(2.6, 4.3, 0.75, 0.35);
    coffeeTable(c, S, -4.5, 3.7);
    waterCooler(c, S, -6.2, -4.2);
    wallPanel(c, townMap(), -c.w / 2 + 0.03, 2.1, -0.4, 2.4, 1.6, Math.PI / 2);
    lamp(c, -3, 0, 3.4); lamp(c, 3, 0, 3.4);
    S.done();
  }, [{ npc: "jake", x: 0, z: -3.8, rot: 0, ax: 0, az: -1.7 }], { floorKind: "tile", accent: "#1f8a70" }),

  "gas-station": () => room("gas-station", 14, 10, "#dcdcd6", "#f6f1ea", (c) => {
    counter(c, -3, -2.8, 4, 1, "#d94b3d", "#f4f4f4");
    c.M.add("register", mat("#34495e"), boxGeo(0.5, 0.35, 0.4, -2.2, 1.25, -2.6));
    const snacks = ["#e45b4f", "#f2c14e", "#4a7bb7", "#6fbf73", "#f28c28", "#b5838d"];
    const snackFinish: ShelfFinish = {
      nose: "#67584b",
      stock: (row, i, h) => {
        const paprika = (Math.floor(i / 3) + row) % 2 === 0;
        const color = paprika ? "#c95a43" : "#d6aa50";
        if (i % 2) return [boxGeo(0.22, h * 0.85, 0.26, 0, h * 0.425, 0), color];
        const slope = 0.065 / h;
        const crimp = new THREE.PlaneGeometry(0.177, 0.039).rotateX(-Math.atan(slope))
          .translate(0, h - 0.020, 0.068 + 0.020 * slope);
        return [foldedPack(0.25, h, 0.74, 0.065), color, [crimp, paprika ? "#e28a6c" : "#eed18d"]];
      },
    };
    shelf(c, 2, 0, 4, 1.6, "#f4f4f4", snacks, 0, 0.8, snackFinish);
    shelf(c, 2, 2.8, 4, 1.6, "#f4f4f4", snacks, 0, 0.8, snackFinish);
    c.M.add("fridge", mat("#dff3fb", { transparent: 0.6 }), boxGeo(3.28, 2.17, 0.8, 4.5, 1.15, -4.4)); c.col.addBox(4.5, -4.4, 3.4, 0.8);
    const fridgeFrame = mat("#637782");
    c.M.addVisual("fridge-back", mat("#607986"), new THREE.PlaneGeometry(3.4, 2.3).translate(4.5, 1.15, -4.775), false);
    for (const x of [2.834, 4.5, 6.166]) c.M.addVisual("fridge-jamb", fridgeFrame,
      boxFaces(0.068, 2.152, 0.058, [0, 1, 4]).translate(x, 1.15, -4.015), false);
    for (const y of [0.037, 2.263]) c.M.addVisual("fridge-frame", fridgeFrame,
      boxFaces(3.4, 0.074, 0.058, [2, 4]).translate(4.5, y, -4.015), false);
    for (const x of [4.36, 4.64]) c.M.addVisual("fridge-pull", mat("#283943"),
      boxFaces(0.05, 0.31, 0.038, [0, 1, 2, 4]).translate(x, 1.19, -3.976), false);
    for (const y of [0.35, 1.05, 1.75]) c.M.addVisual("fridge-shelf", fridgeFrame,
      boxFaces(3.3, 0.045, 0.67, [2, 4]).translate(4.5, y - 0.0225, -4.354), false);
    for (let i = 0; i < 15; i++) c.M.add("drink-" + snacks[i % 6], mat(snacks[i % 6]), cylGeo(0.08, 0.08, 0.3, 3.1 + (i % 5) * 0.7, 0.5 + Math.floor(i / 5) * 0.7, -4.3, 6), false);
    c.M.add("coffee-machine", mat("#2b2b2b"), boxGeo(0.8, 1, 0.6, -6, 1.5, -4.5));
    c.M.add("coffee-table", mat("#9c6b43"), boxGeo(1.6, 1, 0.8, -6, 0.5, -4.5)); c.col.addBox(-6, -4.5, 1.6, 0.8);
    wallPanel(c, textTexture("Gas & Go · Pay here", { bg: "#d94b3d", fg: "#ffffff", w: 768, h: 128 }), -3, 3.3, -c.d / 2 + 0.2, 4, 0.66);
    // an ice-cream freezer, a magazine rack, an ATM, hot dogs on the roller, a trash can, the coffee sign
    const S = smalls(c);
    S.add(boxGeo(1.5, 0.8, 0.8, -5.6, 0.4, 0.6), "#f4f6f8");
    for (const [w, d, ox, oz] of [[1.5, 0.06, 0, -0.37], [1.5, 0.06, 0, 0.37], [0.06, 0.8, -0.72, 0], [0.06, 0.8, 0.72, 0]] as [number, number, number, number][]) S.add(boxGeo(w, 0.06, d, -5.6 + ox, 0.83, 0.6 + oz), "#c9ced6");
    for (let i = 0; i < 8; i++) S.add(boxGeo(0.28, 0.12, 0.26, -6.15 + (i % 4) * 0.36, 0.72, 0.42 + Math.floor(i / 4) * 0.36), ["#f7b2c4", "#fff1d6", "#b8e0d2", "#6b3e26"][i % 4]);
    S.add(boxGeo(1.52, 0.3, 0.02, -5.6, 0.45, 1.01), "#4a90c2");
    c.col.addBox(-5.6, 0.6, 1.5, 0.8);
    S.add(boxGeo(1.2, 1.2, 0.12, -3.2, 0.6, 4.25), "#9aa5ad");
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4; k++) S.add(boxGeo(0.24, 0.3, 0.02, 0, 0, 0).rotateX(-0.25).translate(-3.65 + k * 0.3, 0.36 + r * 0.36, 4.33), ["#e45b4f", "#f2c14e", "#4a7bb7", "#6fbf73", "#8e6bb0", "#f28c28"][(r + k) % 6]);
    c.col.addBox(-3.2, 4.3, 1.3, 0.3);
    S.add(boxGeo(0.62, 1.7, 0.8, 6.6, 0.85, 2.6), "#1f4f8a");
    S.add(boxGeo(0.02, 0.32, 0.42, 6.28, 1.3, 2.6), "#9fd8ff");
    S.add(boxGeo(0.12, 0.12, 0.36, 6.32, 0.98, 2.6), "#c9ced6");
    S.add(boxGeo(0.02, 0.16, 0.6, 6.28, 1.6, 2.6), "#f2c14e");
    c.col.addBox(6.6, 2.6, 0.65, 0.8);
    S.add(boxGeo(0.6, 0.16, 0.4, -4.4, 1.16, -2.8), "#c9ced6");
    for (let i = 0; i < 5; i++) S.add(new THREE.CapsuleGeometry(0.022, 0.36, 3, 6).rotateZ(Math.PI / 2).translate(-4.4, 1.26, -2.95 + i * 0.075), "#b5651d");
    S.add(cylGeo(0.22, 0.2, 0.75, -4.6, 0.375, -4.5, 12), "#3f5a4a");
    S.add(boxGeo(1.4, 1.5, 0.35, 4.6, 0.75, 4.3), "#c9ced6");
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) S.add(boxGeo(0.22, 0.28, 0.06, 4.08 + k * 0.26, 0.28 + r * 0.34, 4.1), ["#f3c04f", "#e63946", "#4a7bb7", "#6a994e", "#f28c28"][(r * 2 + k) % 5]);
    c.col.addBox(4.6, 4.3, 1.45, 0.4);
    c.col.addCircle(-4.6, -4.5, 0.25);
    sign(c, "Fresh Coffee", -6, 2.7, -c.d / 2 + 0.2, 1.8, "#6b3e26", "#ffffff");
    lamp(c, -3, -1, 3.4); lamp(c, 2, 1.4, 3.4); lamp(c, -5.6, 2.4, 3.4);
    S.done();
  }, [{ npc: "dot", x: -3, z: -3.8, rot: 0, ax: -3, az: -1.7 }], { floorKind: "tile", accent: "#d94b3d" }),

  police: () => room("police", 12, 10, "#c9ced6", "#eef1f5", (c) => {
    counter(c, 0, -2.6, 5, 1.1, "#2a3f66", "#e6e9ee");
    c.M.add("glass", mat("#dff3fb", { transparent: 0.3 }), boxGeo(4.88, 1.1, 0.05, 0, 1.65, -2.1), false);
    for (const x of [-2.465, 2.465]) c.M.addVisual("desk-glass-channel", mat("#667985"),
      boxFaces(0.07, 1.12, 0.077, [0, 1, 4, 5]).translate(x, 1.64, -2.1), false);
    c.M.addVisual("desk-glass-rail", mat("#667985"), boxFaces(5, 0.043, 0.077, [2, 4]).translate(0, 2.2, -2.1), false);
    wallPanel(c, textTexture("Maple Harbor Police · Front Desk", { bg: "#2a3f66", fg: "#ffffff", w: 768, h: 128 }), 0, 3.3, -c.d / 2 + 0.2, 4.6, 0.77);
    wallPanel(c, textTexture("EMERGENCY? CALL 911", { bg: "#c62828", fg: "#ffffff", w: 512, h: 128 }), -4.2, 2.3, -c.d / 2 + 0.2, 2.4, 0.6);
    c.M.add("bench", mat("#9c6b43"), boxGeo(2.6, 0.1, 0.6, -3.6, 0.5, 2.8)); c.col.addBox(-3.6, 2.8, 2.7, 0.7);
    const stripe = 0.6 / 13, flagZ = -c.d / 2 + 0.16, canton = 0.36;
    for (let i = 0; i < 13; i++) {
      const inset = i < 7 ? canton : 0;
      c.M.addVisual("flag-stripe", mat(i % 2 ? "#eee8da" : "#b22234"),
        new THREE.PlaneGeometry(0.9 - inset, stripe).translate(4.8 + inset / 2, 2.7 - (i + 0.5) * stripe, flagZ), false);
    }
    c.M.addVisual("flag-canton", mat("#344b70"),
      new THREE.PlaneGeometry(canton, 7 * stripe).translate(4.35 + canton / 2, 2.7 - 3.5 * stripe, flagZ), false);
    plant(c, 5, 3.6, 0.9);
    // a blue rug with the badge's star, behind the counter an officer's desk with files and a coffee mug, filing cabinets
    // with the coffee maker on top; for people waiting a notice board, a row of chairs, a water cooler and a coat rack.
    // (The way round the east end of the counter stays free.)
    const S = smalls(c);
    rug(c, 0, 0.9, 4.6, 3.0, "#2a3f66");
    S.add(new THREE.TorusGeometry(0.95, 0.04, 4, 40).rotateX(Math.PI / 2).translate(0, 0.024, 0.9), "#d9dde2");
    S.add(floorStar(0.68, 0, 0.026, 0.9), "#d9dde2");
    deskS(c, S, -4.3, -4.15, 0);
    for (let i = 0; i < 4; i++) S.add(boxGeo(0.32, 0.025, 0.24, -4.85, 0.795 + i * 0.026, -4.2, 0.15 * i - 0.2), ["#e8c872", "#d9b45a", "#e8c872", "#c94f4f"][i]);
    S.add(cylGeo(0.05, 0.045, 0.11, -3.68, 0.835, -3.98, 10), "#ffffff");
    S.add(new THREE.TorusGeometry(0.03, 0.01, 4, 8).translate(-3.62, 0.84, -3.98), "#ffffff");
    S.add(cylGeo(0.043, 0.043, 0.005, -3.68, 0.888, -3.98, 10), "#5a3a22");
    S.add(boxGeo(0.18, 0.06, 0.22, -3.82, 0.81, -4.38), "#2b2f33");
    S.add(boxGeo(0.21, 0.006, 0.29, -4.45, 0.783, -3.9, 0.3), "#ffffff");
    for (let i = 0; i < 3; i++) {
      const fx = -2.2 + i * 0.54;
      S.add(boxGeo(0.52, 1.35, 0.55, fx, 0.675, -4.72), "#8a939b");
      for (let k = 0; k < 4; k++) { S.add(boxGeo(0.46, 0.28, 0.02, fx, 0.2 + k * 0.32, -4.44), "#a3acb4"); S.add(boxGeo(0.16, 0.03, 0.03, fx, 0.28 + k * 0.32, -4.42), "#3a3d42"); }
    }
    c.col.addBox(-1.66, -4.72, 1.62, 0.55);
    S.add(boxGeo(0.3, 0.36, 0.26, -1.12, 1.53, -4.78), "#1d1d1d");
    S.add(cylGeo(0.08, 0.09, 0.14, -1.12, 1.42, -4.62, 10), "#5a3a22");
    for (let k = 0; k < 3; k++) S.add(boxGeo(0.34, 0.06, 0.26, -2.2, 1.38 + k * 0.06, -4.72, 0.1 * k), ["#e8c872", "#4a7bb7", "#e8c872"][k]);
    wallPanel(c, policeBoard(), c.w / 2 - 0.05, 1.95, 0.75, 2.2, 1.3, -Math.PI / 2);
    S.add(boxGeo(0.04, 1.38, 2.28, c.w / 2 - 0.02, 1.95, 0.75), "#6b4a2a");
    for (const cz of [0.0, 0.62, 1.24]) chairS(S, 5.45, cz, -Math.PI / 2, "#2a3f66");
    c.col.addBox(5.45, 0.62, 0.6, 1.8);
    waterCooler(c, S, -5.55, 1.0);
    coatRack(c, S, -5.4, 4.3);
    lamp(c, -3, 0.8, 3.4); lamp(c, 3, 0.8, 3.4);
    S.done();
  }, [{ npc: "reyes", x: 0, z: -3.6, rot: 0, ax: 0, az: -1.45 }], { floorKind: "tile", accent: "#2a3f66" }),

  apartments: () => room("apartments", 20, 14, "#b58b62", "#f5efe6", (c) => {
    // hallway (west) with Rita's door, and the vacant apartment (east)
    c.M.add("divider", mat("#e6dccd"), boxGeo(0.25, WALL_H, 8.5, -3, WALL_H / 2, -2.75)); c.col.addBox(-3, -2.75, 0.4, 8.5);
    const oak = mat("#937052"), casing = mat("#eadcc5"), west = -Math.PI / 2;
    c.M.addVisual("divider-oak", oak, new THREE.PlaneGeometry(0.25, WALL_H).translate(-3, WALL_H / 2, 1.501));
    for (const side of [-1, 1]) {
      c.M.addVisual("divider-oak", oak, new THREE.PlaneGeometry(0.12, WALL_H).rotateY(side * Math.PI / 2)
        .translate(-3 + side * 0.126, WALL_H / 2, 1.44));
      c.M.addVisual("divider-casing", casing, new THREE.PlaneGeometry(0.063, WALL_H - 0.12).rotateY(side * Math.PI / 2)
        .translate(-3 + side * 0.128, (WALL_H + 0.12) / 2, 1.455));
    }
    c.M.addVisual("divider-base", oak, boxFaces(0.32, 0.12, 0.153, [0, 1, 2, 4]).translate(-3, 0.06, 1.457));
    c.M.addVisual("divider-return", mat("#e6dccd"), boxFaces(0.12, 2.28, 0.5, [0, 1, 2, 5]).translate(-3.105, 1.26, 1.75));
    c.M.addVisual("divider-return-base", oak, boxFaces(0.12, 0.12, 0.5, [0, 1, 5]).translate(-3.105, 0.06, 1.75));
    c.M.add("door-rita", mat("#866b59"), boxGeo(1.2, 2.4, 0.08, -7, 1.2, -c.d / 2 + 0.06), false);
    wallPanel(c, textTexture("2C", { bg: "#c9a227", fg: "#3b2a20", w: 128, h: 96 }), -7, 2.7, -c.d / 2 + 0.2, 0.5, 0.36);
    const leaf = mat("#8a5a44"), brass = mat("#c3a05a");
    c.M.add("door-2b", leaf, boxFaces(0.08, 2.4, 1.2, [0, 2, 3, 4, 5]).translate(-3.1, 1.2, 2.6), false);
    for (const z of [2.07, 3.13]) c.M.addVisual("door-2b-stile", leaf,
      new THREE.PlaneGeometry(0.14, 2.4).rotateY(west).translate(-3.14, 1.2, z), false);
    for (const [y, h] of [[0.18, 0.36], [2.278, 0.244]]) c.M.addVisual("door-2b-rail", leaf,
      new THREE.PlaneGeometry(0.92, h).rotateY(west).translate(-3.14, y, 2.6), false);
    c.M.addVisual("door-2b-panel", mat("#74523e"), new THREE.PlaneGeometry(0.94, 1.82).rotateY(west).translate(-3.126, 1.26, 2.6), false);
    for (const z of [2.028, 3.172]) c.M.addVisual("door-2b-casing", casing,
      boxFaces(0.114, 2.346, 0.056, [0, 1, 4, 5]).translate(-3.108, 1.173, z), false);
    c.M.addVisual("door-2b-casing", casing, boxFaces(0.114, 0.054, 1.2, [0, 1, 2, 3]).translate(-3.108, 2.373, 2.6), false);
    c.M.addVisual("door-2b-lever", brass, boxFaces(0.055, 0.088, 0.071, [1, 2, 4, 5]).translate(-3.161, 1.05, 2.23), false);
    c.M.addVisual("door-2b-lever", brass, boxFaces(0.041, 0.034, 0.141, [1, 2, 3, 4, 5]).translate(-3.195, 1.062, 2.28), false);
    wallPanel(c, textTexture("Hallway · 2nd floor", { bg: "#fff8ec", fg: "#8a5a44", w: 512, h: 96 }), -7, 3.4, -c.d / 2 + 0.2, 2.4, 0.45);
    plant(c, -9.2, 5.5, 0.8);
    // the apartment for rent (bright, some furniture)
    windowBack(c, 3, 3.4); windowBack(c, 7.5, 2.2);
    sofa(c, 5, 1.8, "#9aa5ad", Math.PI);
    table(c, 5, -1.2, { cloth: "#e8e2d6", chairs: 0, w: 1.2, d: 0.7 });
    c.M.add("kitchen", mat("#f4f4f4"), boxGeo(4, 1, 0.7, 5, 0.5, -6.6)); c.col.addBox(5, -6.6, 4, 0.7, "counter");
    c.M.add("fridge", mat("#e6e9ee"), boxGeo(0.9, 2, 0.8, 8.6, 1, -6.5)); c.col.addBox(8.6, -6.5, 0.9, 0.8);
    c.M.add("radiator", mat("#ffffff"), boxGeo(1.6, 0.7, 0.2, 0.5, 0.45, -6.8));
    const slate = mat("#66747a");
    c.M.addVisual("kitchen-toe", slate, new THREE.PlaneGeometry(4, 0.125).translate(5, 0.071, -6.248));
    c.M.addVisual("fridge-reveal", slate, new THREE.PlaneGeometry(0.90, 0.043).translate(8.6, 1.36, -6.094));
    c.M.addVisual("fridge-reveal", slate, new THREE.PlaneGeometry(0.052, 0.32).translate(8.26, 1.085, -6.094));
    for (const dx of [-0.557, -0.186, 0.186, 0.557]) c.M.addVisual("radiator-rib", mat("#c0cbd0"),
      boxFaces(0.259, 0.583, 0.052, [0, 1, 2, 4]).translate(0.5 + dx, 0.45, -6.681));
    c.M.add("boxes", mat("#c8a27a"), boxGeo(0.8, 0.6, 0.6, 1, 0.3, 4.5)); c.col.addBox(1, 4.5, 0.8, 0.6);
    rug(c, 5, 1, 4, 3, "#c9785b");
    wallPanel(c, textTexture("FOR RENT · 2B", { bg: "#ffffff", fg: "#c9785b", w: 512, h: 128 }), 5, 3.5, -c.d / 2 + 0.2, 2.6, 0.65);
    // (16 Nov 2026) the hallway a hallway (a runner, the mailboxes, a bench, the doors' mats) and the kitchen the one
    // Mr. Patel describes ("a fridge, a stove and a dishwasher"; the apartment itself stays unfurnished, as he says):
    // the stove, the dishwasher's front, a sink; a painter's ladder and cans, the last tenant's boxes
    const S = smalls(c);
    rugS(S, -6.6, 2.0, 2.0, 7.2, "#7a3b3b", "#b88a62", 0.12);
    S.add(new THREE.PlaneGeometry(1.62, 0.91).rotateX(-Math.PI / 2).translate(-4.79, 0.015, 2.6), "#b88a62");
    S.add(new THREE.PlaneGeometry(1.73, 0.73).rotateX(-Math.PI / 2).translate(-4.845, 0.018, 2.6), "#7a3b3b");
    S.add(boxGeo(1.2, 0.02, 0.6, -7, 0.03, -6.45), "#716557");
    S.add(boxGeo(0.6, 0.02, 1.2, -3.7, 0.03, 2.6), "#5a4636");
    S.add(new THREE.PlaneGeometry(0.43, 1.16).rotateX(-Math.PI / 2).translate(-3.35, 0.041, 2.6), "#393b37");
    S.add(boxGeo(0.12, 0.95, 1.7, -9.92, 1.55, 3.4), "#b8a05a");
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) S.add(boxGeo(0.02, 0.36, 0.46, -9.85, 1.32 + k * 0.45, 2.85 + i * 0.55), "#8a7638");
    benchS(c, S, -9.5, -3.4, Math.PI / 2, 1.7);
    S.add(boxGeo(0.8, 0.02, 0.62, 3.5, 1.012, -6.6), "#2b2b2b");
    for (const [bx, bz] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) S.add(cylGeo(0.09, 0.09, 0.012, 3.5 + bx, 1.03, -6.6 + bz, 10), "#55595e");
    S.add(boxGeo(0.72, 0.56, 0.02, 3.5, 0.5, -6.24), "#3a3d42"); S.add(boxGeo(0.56, 0.03, 0.04, 3.5, 0.84, -6.22), "#c9cfd4");
    S.add(boxGeo(0.72, 0.72, 0.02, 4.4, 0.52, -6.24), "#66747a"); S.add(boxGeo(0.56, 0.03, 0.04, 4.4, 0.84, -6.22), "#66747a");
    S.add(new THREE.PlaneGeometry(0.63, 0.43).translate(3.5, 0.5, -6.228), "#66747a");
    S.add(new THREE.PlaneGeometry(0.63, 0.63).translate(4.4, 0.52, -6.228), "#c9cfd4");
    S.add(boxGeo(0.8, 0.02, 0.48, 5.9, 1.012, -6.62), "#aab2ba"); S.add(boxGeo(0.04, 0.26, 0.04, 5.9, 1.14, -6.86), "#c9cfd4"); S.add(boxGeo(0.04, 0.04, 0.2, 5.9, 1.27, -6.78), "#c9cfd4");
    for (const s of [-1, 1]) S.add(boxGeo(0.5, 1.5, 0.05, 0, 0.75, 0).rotateX(s * 0.2).translate(8.6, 0, 3.6 + s * 0.3), "#c9a27a");
    S.add(boxGeo(0.5, 0.04, 0.3, 8.6, 1.42, 3.6), "#c9a27a");
    S.add(cylGeo(0.13, 0.13, 0.24, 7.85, 0.12, 4.0, 10), "#f4f4f4"); S.add(cylGeo(0.13, 0.13, 0.24, 7.6, 0.12, 3.5, 10), "#c9785b");
    S.add(boxGeo(0.4, 0.05, 0.3, 7.8, 0.03, 3.0, 0.3), "#8a939b");
    c.col.addBox(8.6, 3.6, 0.7, 0.9);
    S.add(boxGeo(0.6, 0.45, 0.5, 1.85, 0.225, 4.7, 0.2), "#b8926a"); S.add(boxGeo(0.5, 0.4, 0.45, 1.2, 0.8, 4.5, -0.15), "#c8a27a");
    c.col.addBox(1.85, 4.7, 0.7, 0.6);
    S.done();
    lamp(c, 5, 0.5); lamp(c, -6.6, 1);
  }, [{ npc: "rita", x: -7, z: -5.2, rot: 0 }, { npc: "patel", x: 3, z: -2.6, rot: Math.PI / 4 }], { floorKind: "wood", accent: "#8a5a44" }),

  "dans-house": () => room("dans-house", 16, 12, "#a67c52", "#f7ecdc", (c) => {
    const { x, z, width, depth, surface } = DINING;
    const S = smalls(c);
    const hem = 0.055, clothDepth = depth - 0.08, flaxWidth = width - 2 * (0.045 + hem);
    const cloth = (w: number, cx: number) => boxGeo(w, 0.012, clothDepth, cx, surface - 0.006, z);
    table(c, x, z, { cloth: "#d6c4a3", topGeometry: cloth(flaxWidth, x), seats: Object.values(DINING_SEATS), w: width, d: depth, openBack: true });
    // The selvedges meet the flax edge to edge. Cards and dinner plates keep the same level playing surface.
    for (const side of [-1, 1]) S.add(cloth(hem, x + side * (flaxWidth + hem) / 2), "#657887");
    S.add(boxGeo(width, 0.07, depth, x, surface - 0.012 - 0.035, z), "#926443");
    const props = new THREE.Group();
    props.name = DINNER_PROPS;
    const M = new Merger();
    for (let i = 0; i < 4; i++) M.add("plate", mat("#ffffff"), cylGeo(0.2, 0.2, 0.02, 0.6 + i * 0.6, 0.8, -1.5 + (i % 2 ? 0.3 : -0.3), 12), false);
    const baking = mat("#e7dfcd"), dishZ = -1.5, dishW = 0.68, dishD = 0.37, rim = 0.887;
    M.addVisual("lasagna-dish", baking, boxFaces(dishW, rim - 0.80, dishD, [0, 1, 4, 5]).translate(1.5, (rim + 0.80) / 2, dishZ), false);
    for (const side of [-1, 1]) {
      M.addVisual("lasagna-rim", baking, new THREE.PlaneGeometry(dishW, 0.033).rotateX(-Math.PI / 2)
        .translate(1.5, rim, dishZ + side * (dishD - 0.033) / 2), false);
      M.addVisual("lasagna-rim", baking, new THREE.PlaneGeometry(0.033, dishD - 0.066).rotateX(-Math.PI / 2)
        .translate(1.5 + side * (dishW - 0.033) / 2, rim, dishZ), false);
      M.addVisual("lasagna-inner", baking, new THREE.PlaneGeometry(dishW - 0.066, 0.032).rotateY(side > 0 ? Math.PI : 0)
        .translate(1.5, rim - 0.016, dishZ + side * (dishD - 0.066) / 2), false);
      M.addVisual("lasagna-inner", baking, new THREE.PlaneGeometry(dishD - 0.066, 0.032).rotateY(-side * Math.PI / 2)
        .translate(1.5 + side * (dishW - 0.066) / 2, rim - 0.016, dishZ), false);
      M.addVisual("lasagna-handle", baking, profile([[-0.018, -0.088], [0.086, -0.074], [0.112, 0], [0.086, 0.074], [-0.018, 0.088]], 0.03)
        .rotateX(-Math.PI / 2).rotateY(side > 0 ? 0 : Math.PI).translate(1.5 + side * dishW / 2, 0.856, dishZ), false);
    }
    M.addVisual("lasagna-sauce", mat("#ab5438"), new THREE.PlaneGeometry(dishW - 0.066, dishD - 0.066).rotateX(-Math.PI / 2)
      .translate(1.5, 0.863, dishZ), false);
    for (const [dx, dz, w, turn] of [[-0.21, -0.03, 0.083, 0.3], [-0.102, 0.073, 0.062, 0.91], [0.015, -0.078, 0.085, -0.4],
      [0.113, 0.052, 0.078, 0.39], [0.222, -0.047, 0.069, 0.75]]) M.addVisual("lasagna-cheese", mat("#d99b57"),
      profile([[-w, -0.029], [w * 0.26, -0.054], [w, 0.015], [-w * 0.48, 0.036]]).rotateZ(turn).rotateX(-Math.PI / 2)
        .translate(1.5 + dx, 0.865, dishZ + dz), false);
    M.add("vase", mat("#4a7bb7"), cylGeo(0.1, 0.12, 0.3, 2.6, 0.95, -1.5, 8), false);
    for (let i = 0; i < 5; i++) M.add("flowers", mat(["#e84a5f", "#ffd166", "#f7a072"][i % 3], { flat: true }), new THREE.SphereGeometry(0.07, 6, 4).translate(2.52 + (i % 3) * 0.08, 1.2 + (i % 2) * 0.06, -1.55 + (i % 2) * 0.08), false);
    M.build(props, { name: DINNER_PROPS });
    c.g.add(props);
    c.M.add("kitchen", mat("#f4f4f4"), boxGeo(4, 1, 0.7, 5.2, 0.5, -5.3)); c.col.addBox(5.2, -5.3, 4, 0.7, "counter");
    c.M.add("stove", mat("#2b2b2b"), boxGeo(0.9, 0.05, 0.6, 4.2, 1.03, -5.3), false);
    sofa(c, -5, 2.5, "#b5452f", 0, 2.4);
    finishLivingSofa(c.M, -5, 2.5);
    rug(c, -5, 1.2, 3.4, 2.4, "#e8c07a");
    framedArt(c, 7, -5, 2.4, -c.d / 2 + 0.2, 1.8, 1.3);
    framedArt(c, 11, -1.5, 2.6, -c.d / 2 + 0.2, 1.2, 1);
    lamp(c, 1.5, -1.5, 3.1);
    plant(c, -7.2, -5.2, 1);
    c.M.add("coat-rack", mat("#5a3a2a"), cylGeo(0.05, 0.08, 1.8, -2.5, 0.9, 5, 6));
    // (16 Nov 2026) a home: a rug under the dinner table, books, the TV across from the sofa with a low table between,
    // an armchair and a reading lamp, the fridge and the cupboards over the counter, a sideboard with photographs, an
    // evening window
    rugS(S, 1.5, -1.5, 4.6, 3.4, "#8a4b3a", "#e8c07a", 0.16);
    shelf(c, -2.1, -5.72, 1.7, 1.9, "#8a6a4a", ["#b5452f", "#2f6b4f", "#e8c07a", "#34495e", "#c9785b"]);
    S.add(boxGeo(1.9, 0.5, 0.45, -5, 0.25, -5.7), "#6b4a3a"); S.add(boxGeo(1.5, 0.86, 0.06, -5, 1.0, -5.72), "#1d1d1d"); S.add(boxGeo(1.4, 0.76, 0.01, -5, 1.0, -5.685), "#31455c");
    c.col.addBox(-5, -5.7, 1.9, 0.5);
    coffeeTable(c, S, -5, 0.9);
    {
      const P = (g: THREE.BufferGeometry) => g.rotateY(Math.PI / 2).translate(-7.1, 0, -1.6);
      S.add(P(boxGeo(0.9, 0.4, 0.8, 0, 0.3, 0)), "#3f6e8c"); S.add(P(boxGeo(0.9, 0.6, 0.18, 0, 0.75, -0.36)), "#3f6e8c");
      for (const s of [-1, 1]) S.add(P(boxGeo(0.16, 0.3, 0.8, s * 0.42, 0.6, 0)), "#345d77");
      c.col.addBox(-7.1, -1.6, 0.85, 0.95);
      S.add(cylGeo(0.16, 0.18, 0.04, -7.4, 0.02, -0.4, 10), "#3a3d42"); S.add(cylGeo(0.02, 0.02, 1.6, -7.4, 0.8, -0.4, 6), "#3a3d42");
      S.add(new THREE.ConeGeometry(0.26, 0.3, 10, 1, true).translate(-7.4, 1.7, -0.4), "#f2d08a");
      c.col.addCircle(-7.4, -0.4, 0.2);
    }
    S.add(boxGeo(0.85, 1.9, 0.7, 7.5, 0.95, -5.5), "#e6e9ee"); S.add(boxGeo(0.03, 0.5, 0.04, 7.2, 1.2, -5.13), "#8a939b"); S.add(boxGeo(0.86, 0.02, 0.02, 7.5, 1.35, -5.14), "#aab2ba");
    c.col.addBox(7.5, -5.5, 0.85, 0.7);
    S.add(boxGeo(3.2, 0.7, 0.36, 5.0, 2.6, -5.8), "#f4f4f4");
    S.add(boxGeo(3.14, 0.05, 0.31, 5.0, 2.225, -5.8), "#827666");
    for (let i = 0; i < 4; i++) S.add(boxGeo(0.03, 0.2, 0.03, 3.8 + i * 0.8, 2.4, -5.6), "#8a939b");
    S.add(boxGeo(0.7, 0.02, 0.44, 6.1, 1.012, -5.3), "#aab2ba"); S.add(boxGeo(0.04, 0.24, 0.04, 6.1, 1.13, -5.5), "#c9cfd4");
    S.add(boxGeo(0.5, 0.9, 1.9, 7.7, 0.45, 1.6), "#8a6a4a"); S.add(boxGeo(0.56, 0.04, 1.96, 7.7, 0.92, 1.6), "#5a4636");
    for (const [pz, pc] of [[1.0, "#e8c07a"], [1.5, "#b8d8d8"], [2.2, "#f7a072"]] as [number, string][]) { S.add(boxGeo(0.03, 0.26, 0.2, 7.82, 1.08, pz), "#3b2a20"); S.add(boxGeo(0.01, 0.2, 0.15, 7.8, 1.08, pz), pc); }
    c.col.addBox(7.7, 1.6, 0.56, 1.96);
    const winX = 1.6, wallZ = -c.d / 2, winW = 1.5, winY = 2.35, winH = 1.3;
    const jamb = 0.07, sill = 0.12, head = 0.07, frame = "#826348";
    const clearBottom = winY - winH / 2 + sill / 2, clearTop = winY + winH / 2 - head;
    const clearH = clearTop - clearBottom, clearY = (clearBottom + clearTop) / 2;
    S.add(new THREE.PlaneGeometry(winW - 2 * jamb, clearH).translate(winX, clearY, wallZ + 0.045), "#a4b9b8");
    for (const side of [-1, 1]) S.add(boxFaces(jamb, clearH, 0.12, [0, 1, 4])
      .translate(winX + side * (winW - jamb) / 2, clearY, wallZ + 0.06), frame);
    S.add(boxFaces(winW, head, 0.12, [0, 1, 2, 3, 4]).translate(winX, clearTop + head / 2, wallZ + 0.06), frame);
    S.add(boxFaces(winW + 0.2, sill, 0.12, [0, 1, 2, 3, 4])
      .translate(winX, winY - winH / 2, wallZ + 0.06), frame);
    S.done();
  }, [{ npc: "dan", x: -1, z: 2.8, rot: Math.PI * 0.85 }, { npc: "nora", x: 4.2, z: -4.3, rot: 0.3 }], { floorKind: "wood", accent: "#6b4a3a", warm: true }),

  office: () => room("office", 22, 16, "#b9c2cc", "#eef3f7", (c) => {
    counter(c, -7.5, 4.2, 3, 0.9, "#34495e", "#e6e9ee");
    wallPanel(c, textTexture("Brightline", { bg: "#34495e", fg: "#ffd166", w: 512, h: 128 }), -7.5, 3.3, -c.d / 2 + 0.2, 3.2, 0.8);
    // interview/meeting room with glass walls (west)
    c.M.add("glass-wall", mat("#dff3fb", { transparent: 0.28 }), boxGeo(0.08, 2.8, 6, -3.2, 1.4, -4.8), false);
    c.M.add("glass-wall", mat("#dff3fb", { transparent: 0.28 }), boxGeo(3.5, 2.8, 0.08, -9.2, 1.4, -1.8), false);
    const glassTrim = mat("#7a919a");
    c.M.addVisual("meeting-head-rail", glassTrim, boxFaces(0.094, 0.075, 6, [0, 1, 2, 4]).translate(-3.2, 2.8, -4.8), false);
    c.M.addVisual("meeting-end-jamb", glassTrim, boxFaces(0.095, 2.763, 0.072, [0, 1, 4, 5]).translate(-3.2, 1.3815, -1.836), false);
    c.col.addBox(-3.2, -4.8, 0.2, 6); c.col.addBox(-9.2, -1.8, 3.5, 0.2);
    table(c, -7, -5.2, { cloth: "#e9e4da", chairs: 0, w: 2.4, d: 1.2 });
    seat(c, -7, -6.4, 0, "#2d3a4a"); // Ms. Brooks's chair
    seat(c, -6.1, -3.95, Math.PI, "#2d3a4a"); // Greg's (advanced song P27: Vanessa presents at the table's west end)
    const tvZ = -c.d / 2 + 0.1;
    c.M.add("interview-display", mat("#34495e"), boxGeo(2.05, 0.76, 0.08, -7, 2.44, tvZ), false);
    c.M.addVisual("interview-screen", mat("#607789"), new THREE.PlaneGeometry(1.985, 0.695).translate(-7, 2.44, tvZ + 0.042), false);
    for (const [x, h] of [[-7.41, 0.14], [-7, 0.23], [-6.59, 0.32]]) c.M.addVisual("interview-bars", mat("#a8c1c4"),
      new THREE.PlaneGeometry(0.27, h).translate(x, 2.27 + h / 2, tvZ + 0.044), false);
    // desks (open space)
    for (const [dx, dz] of [[1, -4.5], [4, -4.5], [1, -1], [4, -1], [7, -1]]) desk(c, dx, dz);
    // team room with glass walls (north-east corner): Kate and Paul at the table, Sara on the screen
    c.M.add("glass-wall", mat("#dff3fb", { transparent: 0.28 }), boxGeo(0.08, 2.8, 4.7, 6.2, 1.4, -5.65), false);
    c.M.add("glass-wall", mat("#dff3fb", { transparent: 0.28 }), boxGeo(1.8, 2.8, 0.08, 7.1, 1.4, -3.3), false);
    c.col.addBox(6.2, -5.65, 0.2, 4.7); c.col.addBox(7.1, -3.3, 1.8, 0.2);
    table(c, 8.6, -5.7, { cloth: "#e9e4da", chairs: 0, w: 2.5, d: 1 });
    c.col.addBox(8.6, -5.7, 2.5, 1);
    seat(c, 7.75, -6.75, 0.1, "#2d3a4a"); seat(c, 9.45, -6.75, -0.15, "#2d3a4a");
    c.M.add("laptop", mat("#9aa5ad"), boxGeo(0.4, 0.03, 0.28, 7.85, 0.8, -6), false);
    c.M.add("tv", mat("#1d1d1d"), boxGeo(2.2, 1.25, 0.08, 8.6, 2.45, -c.d / 2 + 0.1), false);
    wallPanel(c, videoCall(), 8.6, 2.45, -c.d / 2 + 0.15, 2.04, 1.15);
    wallPanel(c, textTexture("Team Room", { bg: "#34495e", fg: "#ffffff", w: 384, h: 96 }), 8.6, 3.5, -c.d / 2 + 0.2, 1.6, 0.4);
    // kitchen corner with the coffee machine
    counter(c, 8.5, 5.4, 4, 0.8, "#f4f4f4", "#dfe3ea");
    c.M.add("coffee-machine", mat("#1d1d1d"), boxGeo(0.7, 0.8, 0.5, 7.4, 1.5, 5.4));
    c.M.add("coffee-machine-2", mat("#2e8b57"), boxGeo(0.72, 0.15, 0.52, 7.4, 1.95, 5.4));
    c.M.add("fridge", mat("#e6e9ee"), boxGeo(0.9, 2, 0.8, 10.4, 1, 5.406)); c.col.addBox(10.4, 5.4, 0.9, 0.8);
    wallPanel(c, textTexture("Kitchen", { bg: "#2e8b57", fg: "#ffffff", w: 256, h: 64 }), 8.5, 2.6, 5.8, 1.6, 0.4, Math.PI);
    // the printer, "by the window"
    windowBack(c, -1.6, 2.2, 1.8, 2.3);
    const printerShell = mat("#d9dde2");
    c.M.add("printer", printerShell, boxFaces(1, 1, 0.7, [0, 1, 2, 3, 5]).translate(-1.6, 0.5, -7.25));
    c.col.addBox(-1.6, -7.25, 1, 0.7);
    for (const [y, h] of [[0.273, 0.546], [0.884, 0.232]]) c.M.addVisual("printer-shell", printerShell,
      new THREE.PlaneGeometry(1, h).translate(-1.6, y, -6.9));
    for (const x of [-2.046, -1.154]) c.M.addVisual("printer-shell", printerShell,
      new THREE.PlaneGeometry(0.108, 0.222).translate(x, 0.657, -6.9));
    c.M.addVisual("printer-output", mat("#43545b"), new THREE.PlaneGeometry(0.80, 0.226).translate(-1.6, 0.657, -6.953));
    c.M.addVisual("printer-output-floor", mat("#a3afb0"), new THREE.PlaneGeometry(0.784, 0.05).rotateX(-Math.PI / 2).translate(-1.6, 0.547, -6.928));
    c.M.addVisual("printer-sheet", mat("#f3efe1"), new THREE.PlaneGeometry(0.48, 0.095).rotateX(-1.7).translate(-1.67, 0.556, -6.897));
    c.M.addVisual("printer-lid", mat("#b5bfc0"), boxFaces(0.90, 0.058, 0.64, [0, 1, 2, 4, 5]).translate(-1.6, 1.029, -7.25));
    // Emily's small glass office (advanced song P28, the review), south of the meeting room: its north wall is the
    // meeting room's (made a little longer), the door is the gap at the south end of its east wall. Emily sits at
    // her desk facing the door side, the window with the harbor and a plant on the sill on her right.
    const glass = mat("#dff3fb", { transparent: 0.28 });
    c.M.add("glass-wall", glass, boxGeo(1.05, 2.8, 0.08, -6.925, 1.4, -1.8), false); c.col.addBox(-6.925, -1.8, 1.05, 0.2);
    c.M.add("glass-wall", glass, boxGeo(0.08, 2.8, 3.8, -6.4, 1.4, 0.1), false); c.col.addBox(-6.4, 0.1, 0.2, 3.8);
    c.M.add("glass-wall", glass, boxGeo(4.6, 2.8, 0.08, -8.7, 1.4, 3.6), false); c.col.addBox(-8.7, 3.6, 4.6, 0.2);
    for (const fz of [-1.8, 2.0, 3.6]) c.M.add("glass-frame", fz === -1.8 ? glassTrim : mat("#34495e"), boxGeo(0.1, 2.75, 0.1, -6.4, 1.375, fz), false);
    c.M.add("glass-frame", mat("#34495e"), boxGeo(0.1, 0.1, 5.5, -6.4, 2.8, 0.9), false);
    c.M.add("glass-frame", mat("#34495e"), boxGeo(4.55, 0.1, 0.1, -8.725, 2.8, 3.6), false);
    c.M.add("glass-frame", glassTrim, boxGeo(4.55, 0.1, 0.1, -8.725, 2.8, -1.8), false);
    wallPanel(c, textTexture("Emily", { bg: "#34495e", fg: "#ffffff", w: 256, h: 96 }), -6.34, 1.75, 1.2, 0.6, 0.225, Math.PI / 2);
    // the desk: a laptop with a spreadsheet (turned to her), the printed agenda and a pen, a mug
    c.M.add("desk", mat("#e9e4da"), boxGeo(1.6, 0.06, 0.8, -8.9, 0.75, 1.95));
    for (const s of [-0.72, 0.72]) c.M.add("desk-leg", mat("#7a7a7a"), boxGeo(0.06, 0.74, 0.7, -8.9 + s, 0.37, 1.95));
    c.col.addBox(-8.9, 1.95, 1.6, 0.8, "counter");
    c.M.add("laptop", mat("#9aa5ad"), boxGeo(0.4, 0.025, 0.28, -8.95, 0.79, 1.82), false);
    c.M.add("laptop", mat("#9aa5ad"), boxGeo(0.4, 0.26, 0.02, 0, 0, 0).rotateX(0.25).translate(-8.95, 0.92, 1.97), false);
    c.M.add("screen", mat("#e8f1e8", { emissive: "#3a5a46" }), boxGeo(0.36, 0.22, 0.005, 0, 0, 0).rotateX(0.25).translate(-8.95, 0.92, 1.955), false);
    c.M.add("paper", mat("#ffffff"), boxGeo(0.21, 0.004, 0.29, 0, 0.782, 0, 0.2).translate(-8.4, 0, 1.75), false);
    c.M.add("pen", mat("#1f4f8a"), cylGeo(0.008, 0.008, 0.14, 0, 0, 0, 5).rotateZ(Math.PI / 2).rotateY(0.6).translate(-8.3, 0.79, 1.95), false);
    c.M.add("mug-#2e8b57", mat("#2e8b57"), cylGeo(0.05, 0.045, 0.1, -9.5, 0.83, 1.7, 8), false);
    seat(c, -8.9, 0.9, 0, "#2d3a4a"); // Emily's chair
    // behind her: a low cabinet against the glass with binders and a little plant
    c.M.add("cabinet", mat("#c9ced6"), boxGeo(3.4, 0.75, 0.45, -8.9, 0.375, -1.45)); c.col.addBox(-8.9, -1.45, 3.4, 0.45);
    for (let i = 0; i < 6; i++) c.M.add("binder-" + i % 3, mat(["#2c4f8f", "#e8743b", "#2e8b57"][i % 3]), boxGeo(0.07, 0.3, 0.24, -10.2 + i * 0.09, 0.9, -1.45), false);
    c.M.add("pot", mat("#b86b4b"), cylGeo(0.13, 0.1, 0.22, -7.65, 0.86, -1.45, 10), false);
    c.M.add("leaves", mat("#4c8c3c", { flat: true }), new THREE.IcosahedronGeometry(0.22, 0).translate(-7.65, 1.1, -1.45), false);
    // the window in the west wall: the harbor outside, and a plant pot on the sill
    wallPanel(c, harborView(), -c.w / 2 + 0.03, 1.95, 1.2, 2.2, 1.4, Math.PI / 2);
    c.M.add("win-frame", mat("#ffffff"), boxGeo(0.1, 1.5, 0.08, -c.w / 2 + 0.06, 1.95, 1.2), false);
    for (const fz of [0.07, 2.33]) c.M.add("win-frame", mat("#ffffff"), boxGeo(0.1, 1.5, 0.08, -c.w / 2 + 0.06, 1.95, fz), false);
    c.M.add("win-frame", mat("#ffffff"), boxGeo(0.1, 0.08, 2.34, -c.w / 2 + 0.06, 2.68, 1.2), false);
    c.M.add("sill", mat("#ffffff"), boxGeo(0.3, 0.06, 2.4, -c.w / 2 + 0.15, 1.22, 1.2));
    c.M.add("pot", mat("#b86b4b"), cylGeo(0.12, 0.09, 0.2, -c.w / 2 + 0.17, 1.35, 0.55, 10), false);
    c.M.add("leaves", mat("#4c8c3c", { flat: true }), new THREE.IcosahedronGeometry(0.17, 0).translate(-c.w / 2 + 0.17, 1.56, 0.55), false);
    c.M.add("leaves", mat("#5fa24b", { flat: true }), new THREE.IcosahedronGeometry(0.11, 0).translate(-c.w / 2 + 0.2, 1.7, 0.48), false);
    plant(c, -10.2, 6.8, 1.1); plant(c, 1, 6.8, 0.9);
    for (let i = 0; i < 4; i++) lamp(c, -6 + i * 5, 0, 3.6);
    // the open-plan desks get their keyboards, mugs, papers and plants; a lounge corner, a whiteboard, a bookcase of
    // binders, a coat rack by the door, a picture and a water cooler
    const S = smalls(c);
    [[1, -4.5], [4, -4.5], [1, -1], [4, -1], [7, -1]].forEach(([dx, dz], i) => {
      S.add(boxGeo(0.46, 0.02, 0.15, dx, 0.79, dz + 0.08), "#2b2f33");
      S.add(boxGeo(0.07, 0.03, 0.11, dx + 0.36, 0.795, dz + 0.1), "#2b2f33");
      S.add(cylGeo(0.045, 0.04, 0.1, dx + 0.62, 0.83, dz + 0.05, 8), ["#e8743b", "#ffffff", "#2a9d8f", "#f2c14e", "#8e6bb0"][i]);
      S.add(boxGeo(0.21, 0.006, 0.29, dx - 0.5, 0.782, dz + 0.05, 0.15 * (i - 2)), "#ffffff");
      if (i % 2 === 0) { S.add(cylGeo(0.07, 0.055, 0.12, dx - 0.62, 0.84, dz - 0.25, 8), "#b86b4b"); S.add(new THREE.IcosahedronGeometry(0.12, 0).translate(dx - 0.62, 1.0, dz - 0.25), "#4c8c3c"); }
      else S.add(boxGeo(0.14, 0.18, 0.02, dx - 0.6, 0.87, dz - 0.25), "#c9a227");
    });
    rug(c, -2.6, 4.7, 4.0, 3.0, "#5b7088");
    table(c, -3.3, 0.9, { round: true, cloth: "#e9e4da", chairs: 4, chairColor: "#2d3a4a", from: Math.PI / 4 });
    S.add(boxGeo(0.34, 0.02, 0.24, -3.4, 0.8, 0.8, 0.4), "#9aa5ad");
    S.add(boxGeo(0.21, 0.006, 0.29, -3.0, 0.792, 1.1, -0.3), "#ffffff");
    rug(c, -3.3, 0.9, 3.0, 3.0, "#d6dde5");
    sofa(c, -2.6, 5.7, "#34495e", Math.PI, 2.4);
    coffeeTable(c, S, -2.6, 4.4, "#e9e4da");
    plant(c, -4.9, 5.8, 0.9);
    wallPanel(c, officeBoard(), 2.6, 2.1, -c.d / 2 + 0.06, 2.4, 1.4);
    S.add(boxGeo(2.5, 0.06, 0.12, 2.6, 1.34, -c.d / 2 + 0.1), "#c9ced6");
    framedArt(c, 3, 4.9, 2.2, -c.d / 2 + 0.2, 1.1, 0.85);
    shelf(c, c.w / 2 - 0.3, 0.4, 3.6, 2.2, "#c9ced6", ["#2c4f8f", "#e8743b", "#2e8b57", "#f4f4f4", "#8e6bb0"], -Math.PI / 2, 0.45);
    coatRack(c, S, -2.2, 7.1);
    waterCooler(c, S, 6.0, 5.45);
    S.done();
  }, [
    // the office chairs (seat) are 0.48 m high
    { npc: "brooks", x: -7, z: -6.4, rot: 0, sit: true, seat: 0.48 }, { npc: "maria", x: 5.5, z: 2.4, rot: Math.PI },
    { npc: "vanessa", x: -9.4, z: -5.0, rot: Math.PI / 2, ax: -9.1, az: -3.05 }, { npc: "greg", x: -6.1, z: -3.95, rot: Math.PI, sit: true, seat: 0.48 },
    // there is no way round the desk and the round table to Paul's chair: he is talked to from Kate's spot (he joins her
    // meeting; listed after her, so there the "Kalbėtis" prompt names Kate and E starts it)
    { npc: "kate", x: 7.75, z: -6.75, rot: 0.1, sit: true, seat: 0.48, ax: 8.6, az: -4.35 }, { npc: "paul", x: 9.45, z: -6.75, rot: -0.15, sit: true, seat: 0.48, ax: 8.6, az: -4.35 },
    { npc: "emily", x: -8.9, z: 0.9, rot: 0, sit: true, seat: 0.48, ax: -8.9, az: 3.0 },
  ], { floorKind: "carpet", accent: "#34495e" }),

  "the-pier": () => room("the-pier", 18, 14, "#8f6b4e", "#eaf3f7", (c) => {
    const windowZ = -c.d / 2, horizon = 0.77, sill = 0.48;
    for (const [i, wx] of [-6, 0, 6].entries()) {
      const shore = [[0.19, 0.35, 0.13], [0.033, 0.07, 0.04], [0.13, 0.26, 0.20]][i];
      c.M.add("win-sky", mat("#9bbfc4", { emissive: "#364f53" }),
        new THREE.PlaneGeometry(5, 3.4 - horizon).translate(wx, (3.4 + horizon) / 2, windowZ + 0.045), false);
      c.M.add("win-water", mat("#668d98", { emissive: "#294249" }),
        new THREE.PlaneGeometry(5, horizon - sill).translate(wx, (sill + horizon) / 2, windowZ + 0.045), false);
      c.M.addVisual("win-shore", mat("#bc9064", { emissive: "#483426" }),
        profile([[-2.5, 0], [2.5, 0], [2.5, shore[2]], [0.7, shore[1] * 0.84],
          [-0.85, shore[1]], [-2.5, shore[0]]]).translate(wx, horizon, windowZ + 0.049), false);
      c.M.addVisual("win-glint", mat("#92b0b2"), new THREE.PlaneGeometry(1.25, 0.018)
        .translate(wx - 1.32, horizon - 0.11 + i * 0.037, windowZ + 0.049), false);
      c.M.add("win-frame", mat("#344d54"), boxGeo(5.2, 0.12, 0.12, wx, sill, windowZ + 0.06), false);
      c.M.add("win-mullion", mat("#dedfd6"), boxGeo(0.1, 3.4 - sill, 0.1, wx, (3.4 + sill) / 2, windowZ + 0.06), false);
    }
    c.M.addVisual("win-sail", mat("#eee4cf", { emissive: "#544c3a" }),
      profile([[-0.43, 0.05], [0.26, 0.05], [0.22, 0.87]]).translate(1.12, horizon - 0.15, windowZ + 0.054), false);
    c.M.addVisual("win-hull", mat("#40575f"), profile([[-0.5, 0.02], [-0.31, -0.09], [0.37, -0.09], [0.5, 0.02]])
      .translate(1.12, horizon - 0.15, windowZ + 0.054), false);
    // the date (Sam or Emma) waits at the middle table, on its one chair on the far side; you stand on the near side
    for (const [tx, tz] of [[-5, -3.5], [0, -3.5], [5, -3.5], [-5, 1], [5, 1]]) {
      const date = tx === 0 && tz === -3.5;
      table(c, tx, tz, { round: true, cloth: "#f7f1e6", chairs: date ? 1 : 2, from: date ? -Math.PI / 2 : undefined, chairColor: "#1d4e6b" });
    }
    for (const [tx, tz] of [[-5, -3.5], [0, -3.5], [5, -3.5], [-5, 1], [5, 1]]) c.M.add("candle", mat("#fff3c4", { emissive: "#c99a2e" }), cylGeo(0.04, 0.04, 0.18, tx, 0.88, tz, 6), false);
    counter(c, 0, 3.8, 5, 0.9, "#1d4e6b", "#eaf3f7");
    // the kitchen along the east wall (advanced song P28): a steel counter with the stove, Chef Whitaker and Mia
    c.M.add("kitchen", mat("#c9ced3"), boxGeo(0.8, 1, 3.6, 8.5, 0.5, -0.8)); c.col.addBox(8.5, -0.8, 0.8, 3.6, "counter");
    c.M.addVisual("kitchen-worktop", mat("#89979c"), boxFaces(0.8, 0.075, 3.6, [1, 2, 4]).translate(8.499, 0.964, -0.799));
    for (const pz of [-1.67, 0.08]) c.M.addVisual("kitchen-door-face", mat("#a8b2b4"),
      new THREE.PlaneGeometry(1.59, 0.69).rotateY(-Math.PI / 2).translate(8.098, 0.49, pz));
    c.M.add("stove", mat("#2b2b2b"), boxGeo(0.66, 0.05, 1.3, 8.5, 1.03, -1.7), false);
    for (const [pz, pc, r] of [[-2.05, "#9aa5ad", 0.19], [-1.35, "#b86b4b", 0.215]] as const) {
      const rim = 1.29, base = 1.05;
      c.M.addVisual("pot-" + pc, mat(pc), new THREE.CylinderGeometry(r, r - 0.03, rim - base, 8, 1, true)
        .translate(8.5, (rim + base) / 2, pz), false);
      c.M.addVisual("pot-mouth", mat("#515c61"),
        new THREE.CircleGeometry(r - 0.01, 8).rotateX(-Math.PI / 2).translate(8.5, rim - 0.018, pz), false);
      c.M.addVisual("pot-lip", mat("#b4bec0"),
        new THREE.RingGeometry(r - 0.038, r + 0.012, 8).rotateX(-Math.PI / 2).translate(8.5, rim + 0.002, pz), false);
      for (const side of [-1, 1]) c.M.addVisual("pot-handle", mat("#515c61"),
        boxFaces(0.115, 0.044, 0.11, [1, 2, side > 0 ? 4 : 5]).translate(8.5, 1.225, pz + side * (r + 0.033)), false);
    }
    for (const pz of [-0.2, 0.25, 0.7]) c.M.add("plate", mat("#ffffff"), cylGeo(0.17, 0.17, 0.02, 8.4, 1.02, pz, 12), false);
    wallPanel(c, textTexture("Kitchen", { bg: "#1d4e6b", fg: "#ffffff", w: 256, h: 64 }), c.w / 2 - 0.12, 2.5, -0.8, 1.4, 0.35, -Math.PI / 2);
    c.M.add("lifebuoy", mat("#e45b4f"), new THREE.TorusGeometry(0.4, 0.12, 8, 16).rotateY(Math.PI / 2).translate(-c.w / 2 + 0.2, 2.6, 0), false);
    lamp(c, -5, -3.5, 3.2); lamp(c, 0, -3.5, 3.2); lamp(c, 5, -3.5, 3.2);
    plant(c, 8, 5.5, 0.9);
  }, [{ npc: "sam", x: 0, z: -4.45, rot: 0, sit: true, ax: 0, az: -2.25 }, { npc: "emma", x: 0, z: -4.45, rot: 0, sit: true, ax: 0, az: -2.25 },
    { npc: "whitaker", x: 7.5, z: -1.3, rot: -Math.PI / 2, ax: 5.95, az: -1.1 }, { npc: "russo", x: 7.55, z: 0.45, rot: -Math.PI / 2 - 0.35 }],
    { floorKind: "wood", accent: "#1d4e6b", warm: true }),

  // Harbor Family Clinic: a small waiting corner by the door, the exam room behind it. Dr. Carter stands
  // beside the exam table.
  clinic: () => room("clinic", 16, 12, "#e4ebee", "#f3f8f9", (c) => {
    // exam table against the back wall (head end raised, a paper sheet), with a step
    c.M.add("exam-base", mat("#dfe6ea"), boxGeo(1.9, 0.62, 0.62, -0.1, 0.31, -5.25));
    c.M.add("exam-pad", mat("#4a90a8"), boxGeo(2.05, 0.14, 0.78, -0.1, 0.69, -5.25));
    c.M.add("exam-pad", mat("#4a90a8"), boxGeo(0.66, 0.12, 0.78, 0, 0, 0).rotateZ(-0.42).translate(-0.86, 0.88, -5.25));
    c.M.addVisual("exam-pad-trim", mat("#397584"), boxFaces(2.052, 0.054, 0.782, [0, 1, 3, 4, 5]).translate(-0.1, 0.646, -5.25));
    c.M.addVisual("exam-paper", mat("#ffffff"), new THREE.PlaneGeometry(1.555, 0.56).rotateX(-Math.PI / 2)
      .translate(0.1485, 0.767, -5.25), false);
    c.M.addVisual("exam-paper", mat("#ffffff"), new THREE.PlaneGeometry(0.56, 0.099).rotateY(Math.PI / 2)
      .translate(0.926, 0.7175, -5.25), false);
    c.M.add("exam-base", mat("#dfe6ea"), boxGeo(0.5, 0.22, 0.34, 0.2, 0.11, -4.62));
    c.col.addBox(-0.1, -5.2, 2.1, 1.1);
    // sink and cabinets
    counter(c, -4.6, -5.5, 3.4, 0.7, "#dfe6ea", "#f4f7f8");
    c.M.add("sink", mat("#c9d3d8"), boxGeo(0.62, 0.05, 0.42, -5.5, 1.07, -5.45), false);
    c.M.add("faucet", mat("#9aa5ad"), cylGeo(0.03, 0.03, 0.32, -5.5, 1.24, -5.72, 6), false);
    c.M.add("cabinet", mat("#e9eff2"), boxGeo(3.4, 0.9, 0.4, -4.6, 2.55, -5.78));
    c.M.addVisual("cabinet-reveal", mat("#b4c3c7"), new THREE.PlaneGeometry(3.4, 0.85).translate(-4.6, 2.55, -5.574));
    for (const x of [-5.72, -4.6, -3.48]) {
      c.M.addVisual("cabinet-door", mat("#e9eff2"), new THREE.PlaneGeometry(1.06, 0.72).translate(x, 2.604, -5.562));
      c.M.addVisual("cabinet-edge", mat("#859ba3"), new THREE.PlaneGeometry(1.06, 0.058).translate(x, 2.215, -5.562));
      c.M.addVisual("cabinet-pull", mat("#43545b"), boxFaces(0.22, 0.035, 0.045, [0, 1, 2, 4]).translate(x, 2.329, -5.549));
    }
    for (const [gx, gc] of [[-3.6, "#6fbf73"], [-3.2, "#4a7bb7"]] as [number, string][]) c.M.add("goods-" + gc, mat(gc), boxGeo(0.3, 0.16, 0.2, gx, 1.16, -5.6), false);
    // blood pressure monitor by the table, the doctor's desk, the eye chart, the lungs poster
    c.M.add("bp-monitor", mat("#34495e"), boxGeo(0.34, 0.28, 0.1, -1.95, 1.65, -c.d / 2 + 0.06), false);
    c.M.add("bp-screen", mat("#bfe8d8", { emissive: "#2c5a48" }), boxGeo(0.24, 0.14, 0.02, -1.95, 1.68, -c.d / 2 + 0.12), false);
    desk(c, 4.8, -5.1);
    wallPanel(c, eyeChart(), c.w / 2 - 0.05, 2.1, -2.2, 0.8, 1.2, -Math.PI / 2);
    // (its top a few cm under the clinic's sign: they shared a strip of the same plane)
    wallPanel(c, lungsPoster(), 2.3, 2.32, -c.d / 2 + 0.2, 0.9, 1.12);
    sign(c, "Harbor Family Clinic", -0.1, 3.45, -c.d / 2 + 0.2, 4.4, "#3a86b0", "#ffffff");
    // waiting corner: seats along the west wall, magazines, water cooler, check-in desk
    c.M.add("seats", mat("#3a86b0"), boxGeo(0.6, 0.45, 2.8, -7.35, 0.45, 0.3));
    c.M.add("seats", mat("#3a86b0"), boxGeo(0.1, 0.6, 2.8, -7.62, 0.9, 0.3));
    c.col.addBox(-7.35, 0.3, 0.7, 2.9);
    c.M.add("coffee-table", mat("#c8a27a"), boxGeo(0.6, 0.42, 1.1, -6.3, 0.21, 0.3)); c.col.addBox(-6.3, 0.3, 0.6, 1.1);
    for (const [mz, mc] of [[0, "#e45b4f"], [0.45, "#f2c14e"]] as [number, string][]) c.M.add("goods-" + mc, mat(mc), boxGeo(0.34, 0.02, 0.26, -6.3, 0.43, mz), false);
    c.M.add("cooler", mat("#f4f6f8"), boxGeo(0.45, 1.0, 0.45, -7.4, 0.5, -3.2)); c.col.addBox(-7.4, -3.2, 0.5, 0.5);
    c.M.add("cooler-bottle", mat("#9fd3ec", { transparent: 0.6 }), cylGeo(0.17, 0.17, 0.45, -7.4, 1.23, -3.2, 12), false);
    counter(c, -4.6, 3.5, 2.8, 0.8, "#3a86b0", "#f4f7f8");
    c.M.add("monitor", mat("#1d1d1d"), boxGeo(0.5, 0.34, 0.05, -4.2, 1.3, 3.3));
    sign(c, "Check-in", -4.6, 0.6, 3.93, 1.4, "#ffffff", "#3a86b0");
    // east side: a doctor's scale, a stool, a second exam room's door, hand sanitizer
    c.M.add("scale", mat("#dfe3e6"), boxGeo(0.5, 0.08, 0.55, 6.9, 0.04, -1.2));
    c.M.add("scale-post", mat("#9aa5ad"), boxGeo(0.07, 1.5, 0.07, 6.9, 0.8, -1.45));
    c.M.add("scale-post", mat("#9aa5ad"), boxGeo(0.34, 0.07, 0.06, 6.9, 1.45, -1.42));
    c.col.addBox(6.9, -1.25, 0.6, 0.6);
    c.M.add("stool", mat("#34495e"), cylGeo(0.22, 0.22, 0.08, 2.75, 0.58, -5.05, 12));
    c.M.add("stool-leg", mat("#9aa5ad"), cylGeo(0.03, 0.03, 0.55, 2.75, 0.28, -5.05, 6));
    c.col.addCircle(2.75, -5.05, 0.24);
    c.M.add("door-exam2", mat("#8fbcd0"), boxGeo(0.08, 2.3, 1.2, c.w / 2 - 0.05, 1.15, 1.6), false);
    c.M.add("door-handle", mat("#9aa5ad"), boxGeo(0.06, 0.06, 0.24, c.w / 2 - 0.12, 1.1, 1.15), false);
    wallPanel(c, textTexture("Exam Room 2", { bg: "#ffffff", fg: "#3a86b0", w: 384, h: 96 }), c.w / 2 - 0.06, 2.6, 1.6, 1.3, 0.33, -Math.PI / 2);
    c.M.add("sanitizer", mat("#dfe6ea"), boxGeo(0.16, 0.26, 0.1, 3.9, 1.3, -c.d / 2 + 0.06), false);
    plant(c, -7.2, 5.1, 0.9); plant(c, 7.2, 5, 0.9);
    lamp(c, -3.05, -3.4, 3.3); lamp(c, 4.8, -3.4, 3.3); lamp(c, -5.5, 0.5, 3.3);
  }, [{ npc: "carter", x: 1.75, z: -4.3, rot: -0.12 }], { floorKind: "tile", accent: "#3a86b0" }),

  // Harbor Market: fruit, vegetables and bread at the front by the door (west), two aisles, the dairy fridges
  // along the back, two checkout lanes and the self-checkout. Marcus works lane 1. The aisle numbers follow
  // the conversation (rice and pasta in aisle 3, coffee and tea in aisle 4, dairy in aisle 7 at the back).
  market: () => room("market", 22, 16, "#ece8df", "#f7f2e8", (c) => {
    const fruit = ["#e63946", "#f4a261", "#ffbe0b", "#8ab17d", "#2a9d8f", "#e76f51"];
    // produce tables, then a table of bread (front, west)
    [0.2, 2.6].forEach((pz, k) => {
      c.M.add("counter-#8a5a3c", mat("#8a5a3c"), boxGeo(1.4, 0.8, 2.2, -9, 0.4, pz));
      for (let i = 0; i < 24; i++) {
        const col = fruit[(k * 3 + Math.floor(i / 8)) % fruit.length];
        c.M.add("goods-" + col, mat(col, { flat: true }), new THREE.SphereGeometry(0.13, 6, 5).translate(-9.5 + (i % 4) * 0.33, 0.9, pz - 0.95 + Math.floor(i / 4) * 0.33), false);
      }
      c.col.addBox(-9, pz, 1.4, 2.2, "counter");
    });
    c.M.add("counter-#8a5a3c", mat("#8a5a3c"), boxGeo(1.4, 0.8, 2.2, -9, 0.4, 5));
    for (let i = 0; i < 8; i++) c.M.add("bread-" + (i % 2), mat(["#c68642", "#e0a45e"][i % 2], { flat: true }), new THREE.CapsuleGeometry(0.11, 0.34, 3, 6).rotateX(Math.PI / 2).translate(-9.4 + (i % 2) * 0.7, 0.93, 4.2 + Math.floor(i / 2) * 0.5), false);
    c.col.addBox(-9, 5, 1.4, 2.2, "counter");
    sign(c, "Fresh Produce · Bakery", -9, 2.9, 2.6, 2.8, "#23704a", "#ffffff");
    // two aisles (shelves back to back)
    const goodsA = ["#d6b77b", "#b96044"], goodsB = ["#406b65", "#eee3c9"];
    for (const [rz, name, sx, palette] of [[-4.6, "Aisle 4 · Coffee · Tea", -0.35, goodsB], [-1.8, "Aisle 3 · Rice · Pasta", -2.89, goodsA]] as const) {
      for (const side of [1, -1]) shelf(c, -1.2, rz + side * 0.25, 11.8, 1.9, "#f4f4f4", palette, side > 0 ? 0 : Math.PI, 0.5, {
        stock: (row, k, h) => {
          const bag = side > 0 ? k < 18 : k >= 18;
          if (bag && palette === goodsA && k % 9 === 4) {
            return [profile([[-0.135, 0], [0.135, 0], [0.135, h * 0.74], [0.09, h],
              [-0.09, h], [-0.135, h * 0.74]], 0.26), palette[0]];
          }
          if (bag) return [foldedPack(0.27, h * 0.85, 0.68, 0.043), palette[0]];
          return [foldedPack(0.218, 0.19 + row * 0.04, 1, 0.022), palette[1]];
        },
      });
      if (palette === goodsB) {
        const label = textTexture(name, { bg: "#ffffff", fg: "#23704a", w: 512, h: 128 });
        // Crop the white margin at both ends of the vertical axis while keeping the text at its original scale.
        label.offset.y = 1 / 6;
        label.repeat.y = 2 / 3;
        wallPanel(c, label, sx, 2.4, rz, 3, 0.5);
      } else sign(c, name, sx, 2.75, rz, 3, "#ffffff", "#23704a");
    }
    // dairy fridges along the back wall (open boxes behind glass doors, three shelves of milk, eggs, cheese…)
    for (let i = 0; i < 4; i++) {
      const fx = -0.8 + i * 2.6;
      const fridge = mat("#e8edf0");
      c.M.add("fridge", fridge, boxGeo(2.5, 2.2, 0.1, fx, 1.1, -7.9));
      c.M.add("fridge", fridge, boxGeo(2.5, 0.3, 0.8, fx, 0.15, -7.55));
      c.M.add("fridge", fridge, boxGeo(2.5, 0.2, 0.8, fx, 2.1, -7.55));
      for (const s of [-1, 1]) c.M.add("fridge", fridge, boxGeo(0.08, 2.2, 0.8, fx + s * 1.21, 1.1, -7.55));
      for (const y of [0.92, 1.54]) c.M.add("fridge", fridge, boxGeo(2.34, 0.03, 0.66, fx, y, -7.55), false);
      for (let s = 0; s < 3; s++) for (let k = 0; k < 6; k++) {
        const gc = ["#ffffff", "#f2e3c6", "#ffd23f", "#9fd3ec", "#f7a7b8"][(i + s + k) % 5];
        c.M.add("goods-" + gc, mat(gc), boxGeo(0.26, 0.3, 0.26, fx - 0.95 + k * 0.38, 0.45 + s * 0.62, -7.45), false);
      }
      c.M.add("fridge-glass", mat("#dff3fb", { transparent: 0.35 }), boxGeo(2.34, 1.7, 0.04, fx, 1.15, -7.14), false);
    }
    c.col.addBox(3.1, -7.55, 10.4, 0.8);
    sign(c, "Aisle 7 · Dairy · Eggs", 3.95, 2.45, -7.08, 3.2, "#9fd3ec", "#1f4f8a");
    sign(c, "HARBOR MARKET", 3.1, 3.5, -c.d / 2 + 0.2, 4, "#23704a", "#ffffff");
    wallPanel(c, textTexture("Orange Juice · 2 for $5", { bg: "#ffd23f", fg: "#b3261e", w: 512, h: 128 }), -4.2, 2.3, -c.d / 2 + 0.2, 2.8, 0.7);
    // checkout lanes: a belt, the register, a card reader, a candy rack
    const candy = ["#e45b4f", "#f2c14e", "#4a7bb7", "#6fbf73", "#f28c28", "#b5838d"];
    for (const [lx, open] of [[-3.6, true], [2.4, false]] as [number, boolean][]) {
      counter(c, lx, 1.8, 3.4, 0.9, "#23704a", "#e6e9ee");
      c.M.add("conveyor", mat("#2b2f33"), boxGeo(2.1, 0.03, 0.6, lx - 0.55, 1.1, 1.8), false);
      const displayX = lx + (open ? 1.38 : 1.1), displayY = open ? 1.26 : 1.42;
      c.M.add(open ? "lane-one-display" : "register", mat("#34495e"), boxGeo(open ? 0.37 : 0.46, open ? 0.23 : 0.34, 0.1, displayX, displayY, 1.55));
      c.M.add("screen", mat("#bfe8d8", { emissive: "#2c5a48" }), boxGeo(open ? 0.31 : 0.38, open ? 0.17 : 0.26, 0.02, displayX, displayY, 1.61), false);
      const readerX = lx + 1.25;
      if (open) {
        c.M.addVisual("register-neck", mat("#34495e"), boxFaces(0.13, 0.072, 0.094, [0, 1, 4, 5]).translate(displayX, 1.116, 1.55));
        c.M.addVisual("register-reader", mat("#34495e"), profile([[-0.11, 1.08], [0.11, 1.08], [0.11, 1.145], [-0.11, 1.222]], 0.16)
          .rotateY(-Math.PI / 2).translate(readerX, 0, 2.08));
        for (const [offset, depth, color] of [[-0.064, 0.043, "#bfe8d8"], [0.033, 0.09, "#202c37"]] as const) {
          c.M.addVisual("reader-face", mat(color), new THREE.PlaneGeometry(0.109, depth)
            .rotateX(-Math.PI / 2 + Math.atan(0.35)).translate(readerX, 1.190 - offset * 0.35, 2.08 + offset), false);
        }
      } else c.M.add("register", mat("#34495e"), boxGeo(0.16, 0.1, 0.22, readerX, 1.14, 2.08));
      c.M.add("shelf-#c94f7c", mat("#c94f7c"), boxGeo(0.5, 1.2, 0.4, lx - 1.95, 0.6, 2.1)); c.col.addBox(lx - 1.95, 2.1, 0.5, 0.4);
      for (let k = 0; k < 6; k++) { const gc = candy[k]; c.M.add("goods-" + gc, mat(gc), boxGeo(0.12, 0.16, 0.06, lx - 2.12 + (k % 3) * 0.17, 0.75 + Math.floor(k / 3) * 0.3, 2.32), false); }
      c.M.add("sign-pole", mat("#9aa5ad"), cylGeo(0.03, 0.03, 1.1, lx + 1.55, 1.55, 1.45, 6));
      wallPanel(c, textTexture(open ? "1" : "Closed", { bg: open ? "#23704a" : "#9aa5ad", fg: "#ffffff", w: 256, h: 128 }), lx + 1.55, 2.2, 1.46, 0.6, 0.3);
    }
    // self-checkout: two kiosks with a scanner, a screen and a bagging area
    for (const kx of [5.5, 7.9]) {
      c.M.add("kiosk", mat("#2f3a40"), boxGeo(0.7, 1.0, 0.6, kx, 0.5, 1.5));
      c.M.add("scanner", mat("#9fd3ec", { emissive: "#2d5566" }), boxGeo(0.56, 0.03, 0.46, kx, 1.02, 1.5), false);
      c.M.add("kiosk", mat("#2f3a40"), boxGeo(0.12, 0.5, 0.12, kx, 1.25, 1.2));
      c.M.add("screen", mat("#bfe8d8", { emissive: "#2c5a48" }), boxGeo(0.5, 0.36, 0.04, 0, 0, 0).rotateX(-0.3).translate(kx, 1.52, 1.3), false);
      c.M.add("bagging", mat("#dfe3e6"), boxGeo(0.7, 0.8, 0.55, kx + 0.8, 0.4, 1.5));
      c.M.add("bag", mat("#f4f1ea"), boxGeo(0.4, 0.42, 0.28, kx + 0.8, 1.01, 1.5), false);
      c.col.addBox(kx + 0.4, 1.5, 1.6, 0.65);
    }
    sign(c, "Self-Checkout", 6.7, 2.6, 1.3, 2.2, "#ffffff", "#23704a");
    sign(c, "Harbor Rewards · Ask for a card!", -3.6, 3.3, 1.35, 3, "#23704a", "#ffffff");
    // baskets and carts by the door
    for (let i = 0; i < 4; i++) c.M.add("basket", mat("#d9452b"), boxGeo(0.5, 0.2, 0.36, 2.6, 0.1 + i * 0.16, 6.3));
    c.col.addBox(2.6, 6.3, 0.6, 0.45);
    for (let i = 0; i < 2; i++) {
      const cx = -6.6 + i * 0.36;
      c.M.add("cart", mat("#b9c2c9"), boxGeo(0.9, 0.42, 0.56, cx, 0.86, 6.2));
      c.M.add("cart", mat("#b9c2c9"), boxGeo(0.72, 0.05, 0.5, cx + 0.05, 0.3, 6.2));
      c.M.add("cart-handle", mat("#d9452b"), boxGeo(0.07, 0.07, 0.62, cx - 0.47, 1.12, 6.2));
    }
    c.col.addBox(-6.4, 6.2, 1.4, 0.7);
  }, [{ npc: "marcus", x: -2.6, z: 0.85, rot: 0, ax: -2.6, az: 2.85 }], { floorKind: "tile", accent: "#23704a" }),

  // Harbor Fitness: treadmills under the back windows, the bench press and dumbbells by the mirror, mats and
  // balls on the west side, the front desk by the door, the locker-room door at the back. Jordan waits by the bench.
  gym: () => room("gym", 20, 14, "#50575f", "#eef3f4", (c) => {
    windowBack(c, -5.5, 6.4, 2.2, 2.3);
    // treadmills facing the windows
    for (const tx of [-7.6, -5.5, -3.4]) {
      c.M.add("treadmill", mat("#3a3f45"), boxGeo(0.82, 0.22, 1.9, tx, 0.11, -4.9));
      c.M.add("conveyor", mat("#1b1d20"), boxGeo(0.62, 0.03, 1.7, tx, 0.235, -4.85), false);
      for (const s of [-1, 1]) {
        c.M.add("rack", mat("#7d858d"), boxGeo(0.06, 1.15, 0.06, tx + s * 0.37, 0.75, -5.75));
        c.M.add("rack", mat("#7d858d"), boxGeo(0.05, 0.05, 0.6, tx + s * 0.37, 1.2, -5.45));
      }
      c.M.add("treadmill", mat("#3a3f45"), boxGeo(0.78, 0.34, 0.14, tx, 1.38, -5.8).rotateX(0));
      c.M.add("screen", mat("#7fd1c8", { emissive: "#1f5a55" }), boxGeo(0.4, 0.18, 0.02, tx, 1.4, -5.72), false);
      c.col.addBox(tx, -4.9, 0.9, 2);
    }
    // the bench press: a padded bench, two uprights and a loaded barbell
    const bx = 3.2, bz = -3.6;
    c.M.add("bench-pad", mat("#1b1d20"), boxGeo(0.36, 0.12, 1.3, bx, 0.42, bz));
    c.M.add("rack", mat("#7d858d"), boxGeo(0.14, 0.36, 1.0, bx, 0.18, bz));
    for (const s of [-1, 1]) c.M.add("rack", mat("#7d858d"), boxGeo(0.08, 1.25, 0.08, bx + s * 0.55, 0.625, bz - 0.55));
    c.M.add("barbell", mat("#c3cbd2"), cylGeo(0.025, 0.025, 2.1, 0, 0, 0, 8).rotateZ(Math.PI / 2).translate(bx, 1.12, bz - 0.58));
    for (const s of [-1, 1]) for (const [o, r] of [[0.8, 0.24], [0.88, 0.19]] as [number, number][]) {
      c.M.add("plates", mat("#2b2f33"), cylGeo(r, r, 0.06, 0, 0, 0, 16).rotateZ(Math.PI / 2).translate(bx + s * o, 1.12, bz - 0.58));
    }
    c.col.addBox(bx, bz, 0.5, 1.4); c.col.addBox(bx, bz - 0.58, 2.2, 0.3);
    // dumbbells on a two-tier rack along the east wall, a mirror above
    c.M.add("rack", mat("#7d858d"), boxGeo(0.7, 0.06, 3.6, 8.9, 0.42, -1));
    c.M.add("rack", mat("#7d858d"), boxGeo(0.7, 0.06, 3.6, 8.9, 0.82, -1));
    for (const s of [-1, 1]) c.M.add("rack", mat("#7d858d"), boxGeo(0.7, 0.82, 0.06, 8.9, 0.41, -1 + s * 1.77));
    for (let tier = 0; tier < 2; tier++) for (let k = 0; k < 6; k++) {
      const z = -2.5 + k * 0.6, y = 0.55 + tier * 0.4, sz = 0.12 + (k % 3) * 0.02 + tier * 0.02;
      c.M.add("barbell", mat("#c3cbd2"), cylGeo(0.02, 0.02, 0.3, 0, 0, 0, 6).rotateZ(Math.PI / 2).translate(8.9, y, z), false);
      for (const s of [-1, 1]) c.M.add("plates", mat("#2b2f33"), boxGeo(0.09, sz, sz, 8.9 + s * 0.19, y, z), false);
    }
    c.col.addBox(8.9, -1, 0.8, 3.7);
    c.M.add("mirror-frame", mat("#1f7f8c"), boxGeo(0.05, 2.1, 5.6, c.w / 2 - 0.04, 2.1, -1), false);
    c.M.add("mirror", mat("#dfeef6", { emissive: "#6f8a99" }), boxGeo(0.06, 1.9, 5.4, c.w / 2 - 0.08, 2.1, -1), false);
    // kettlebells on the open floor in front of the back wall
    const rowX = 1.10, rowZ = -3.70;
    for (let k = 0; k < 4; k++) {
      const kx = rowX + (k - 1.5) * 0.6, r = 0.12 + k * 0.025;
      const iron = mat("#343d40", { flat: true });
      const body = new THREE.SphereGeometry(r, 10, 8).translate(kx, r, rowZ);
      const positions = body.attributes.position;
      for (let i = 0; i < positions.count; i++) {
        if (positions.getY(i) < r * 0.30) positions.setY(i, 0.002);
      }
      // Color the two shoulder rings edge to edge.
      const indices = Array.from(body.index!.array);
      const shoulder = new THREE.BufferGeometry();
      shoulder.setAttribute("position", positions);
      shoulder.setAttribute("normal", body.attributes.normal);
      shoulder.setAttribute("uv", body.attributes.uv);
      shoulder.setIndex(indices.splice(30, 120));
      body.setIndex(indices);
      c.M.add("kettlebell", iron, body);
      c.M.add("kettlebell-band", mat(k % 2 ? "#80a99c" : "#c4804f", { flat: true }), shoulder);
      const handle = new THREE.TorusGeometry(r * 0.6, 0.025, 6, 12);
      const grip = handle.attributes.position;
      for (let i = 0; i < grip.count; i++) {
        const x = grip.getX(i), y = grip.getY(i), radius = Math.hypot(x, y);
        if (radius < r * 0.6) {
          const scale = 1 - (r * 0.6 - radius) * 0.65 / radius;
          grip.setX(i, x * scale);
          grip.setY(i, y * scale);
        }
      }
      const gripRadius = r * 0.6 + 0.025;
      const gripY = r * 2 + 0.03 + 0.25 * gripRadius;
      c.M.add("kettlebell-handle", iron, handle.scale(1, 1.25, 1).translate(kx, gripY, rowZ));
      // Each bell blocks only its own footprint and clears at the top of its grip.
      c.col.addCircle(kx, rowZ, r, "kettlebell").vault = gripY + 1.25 * gripRadius;
    }
    // locker-room door and a water fountain at the back
    c.M.add("door-locker", mat("#1f7f8c"), boxGeo(1.3, 2.4, 0.08, 7.6, 1.2, -c.d / 2 + 0.06), false);
    c.M.add("door-handle", mat("#c3cbd2"), boxGeo(0.06, 0.3, 0.06, 7.1, 1.1, -c.d / 2 + 0.13), false);
    sign(c, "Locker Rooms", 7.6, 2.85, -c.d / 2 + 0.2, 1.9, "#ffffff", "#1f7f8c");
    c.M.add("fountain-base", mat("#c3cbd2"), boxGeo(0.3, 0.8, 0.24, 5.4, 0.4, -6.85));
    c.M.add("sink", mat("#dfe3e6"), boxGeo(0.55, 0.26, 0.4, 5.4, 0.93, -6.78));
    c.col.addBox(5.4, -6.8, 0.6, 0.45);
    sign(c, "Water", 5.4, 1.75, -c.d / 2 + 0.2, 0.8, "#1f7f8c", "#ffffff");
    sign(c, "ONE MORE REP!", 1.3, 3.2, -c.d / 2 + 0.2, 4, "#f0883e", "#ffffff");
    // stretching mats and exercise balls (west)
    const { x: mx, z: mz, width: mw, depth: md } = GYM_MAT;
    const seam = (GYM_STAGE.player.z + GYM_STAGE.trainer.z) / 2, seamW = 0.072;
    c.M.add("mat-base", mat("#1f7f8c"), boxFaces(mw, 0.02, md, [1, 3, 5]).translate(mx, 0.012, mz), false);
    c.M.add("mat-foam", mat("#205b62"), boxFaces(mw, 0.02, md, [0, 4]).translate(mx, 0.012, mz), false);
    const matTop = (z0: number, z1: number, color: string) => c.M.addVisual("mat-top", mat(color),
      new THREE.PlaneGeometry(mw, z1 - z0).rotateX(-Math.PI / 2).translate(mx, 0.022, (z0 + z1) / 2), false);
    matTop(mz - md / 2, seam - seamW / 2, "#287c83");
    matTop(seam - seamW / 2, seam + seamW / 2, "#69aaa2");
    matTop(seam + seamW / 2, mz + md / 2, "#348a8a");
    for (const zone of [-1, 1]) for (const side of [-1, 1]) {
      const z = seam + zone * md / 4 - side * (md / 4 - 0.16);
      c.M.addVisual("mat-corner", mat("#a4c4ae"),
        profile([[0, 0], [0.39, 0], [0.39, 0.098], [0.108, 0.098], [0.108, 0.29], [0, 0.29]])
          .rotateX(-Math.PI / 2).rotateY(side > 0 ? Math.PI : 0).translate(mx + side * (mw / 2 - 0.16), 0.023, z), false);
    }
    for (const [ex, ez, er, ec] of [[-8.6, -0.6, 0.34, "#f0883e"], [-8.9, 2.45, 0.28, "#5fb3a3"]] as [number, number, number, string][]) {
      c.M.add("ball-" + ec, mat(ec), new THREE.SphereGeometry(er, 14, 10).translate(ex, er, ez));
      c.col.addCircle(ex, ez, er);
    }
    // front desk with towels
    counter(c, 6.4, 4.3, 3.2, 0.8, "#1f7f8c", "#f4f4f4");
    for (let i = 0; i < 3; i++) c.M.add("towels", mat("#ffffff"), boxGeo(0.42, 0.1, 0.3, 7.5, 1.13 + i * 0.1, 4.3), false);
    c.M.add("monitor", mat("#1d1d1d"), boxGeo(0.5, 0.34, 0.05, 5.8, 1.3, 4.05));
    sign(c, "Harbor Fitness", 6.4, 2.4, 3.9, 2.2, "#1f7f8c", "#ffffff");
    plant(c, -9.1, 6.1, 1);
    lamp(c, -5.5, -3.2, 3.4); lamp(c, 3.4, -2.6, 3.4); lamp(c, -5.5, 2.4, 3.4);
  }, [{ npc: "jordan", x: 4.8, z: -2.6, rot: -0.3 }], { floorKind: "carpet", accent: "#1f7f8c" }),

  // Sproutly (advanced song P18): a plant-care app startup in an old brick warehouse. The lounge with beanbags in
  // front of the big screen (west), the wall of sticky notes in the middle with Tyler in front of it, facing the
  // door, his whiteboard beside him, a mezzanine with the red slide (north-east), the long work table and the
  // coffee bar (east), the ping-pong table, and Wi-Fi the scruffy gray terrier asleep by the printer (front, west).
  sproutly: () => room("sproutly", 22, 16, "#b9b4aa", "#e6d3c1", (c) => {
    brickWall(c, 0, -c.d / 2 + 0.02, c.w, 0); // back
    brickWall(c, -c.w / 2 + 0.02, 0, c.d, Math.PI / 2); // west
    brickWall(c, c.w / 2 - 0.02, 0, c.d, -Math.PI / 2); // east
    // high steel-framed factory windows along the back wall
    for (const wx of [-2.6, 0.4, 3.4, 6.2]) factoryWindow(c, wx, 2.4, 1.4, 3.3);
    // the lounge: the big screen (the app on it), a low console and three beanbags on a rug
    c.M.add("tv", mat("#1d1d1d"), boxGeo(3.9, 2.2, 0.08, -6.5, 2.3, -c.d / 2 + 0.1), false);
    wallPanel(c, appScreen(), -6.5, 2.3, -c.d / 2 + 0.16, 3.7, 2.04);
    c.M.add("console", mat("#8a6a4a"), boxGeo(3.2, 0.5, 0.45, -6.5, 0.25, -7.7)); c.col.addBox(-6.5, -7.7, 3.2, 0.45);
    rug(c, -6.4, -5, 6.2, 3.6, "#d9c7a7");
    for (const [bx, bz, bc] of [[-8.4, -4.7, "#e8a33d"], [-6.4, -4.2, "#3f8f8f"], [-4.4, -4.8, "#7a5ea8"]] as [number, number, string][]) beanbag(c, bx, bz, bc);
    // the wall of sticky notes: a freestanding board in the middle, Tyler in front of it
    c.M.add("partition", mat("#f4f1ea"), boxGeo(5.4, 2.3, 0.12, 2.2, 1.3, -5.4));
    c.M.add("partition-frame", mat("#2f3a40"), boxGeo(5.5, 0.08, 0.16, 2.2, 2.48, -5.4), false);
    for (const s of [-1, 1]) c.M.add("partition-frame", mat("#2f3a40"), boxGeo(0.12, 0.12, 0.8, 2.2 + s * 2.55, 0.06, -5.4));
    for (const s of [-1, 1]) c.M.add("partition-frame", mat("#2f3a40"), boxGeo(0.08, 2.4, 0.16, 2.2 + s * 2.74, 1.25, -5.4), false);
    wallPanel(c, stickyNotes(), 2.2, 1.35, -5.33, 5.2, 2.1);
    c.col.addBox(2.2, -5.4, 5.6, 0.8);
    // Tyler's rolling whiteboard: three boxes and arrows
    const wb = new THREE.Group();
    wb.position.set(5.6, 0, -4.1); wb.rotation.y = -0.45;
    const board = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.05, 0.05), mat("#f7f7f2"));
    board.position.y = 1.55; wb.add(board);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.95), new THREE.MeshBasicMaterial({ map: whiteboardPlan(), toneMapped: false }));
    face.position.set(0, 1.55, 0.03); wb.add(face);
    for (const s of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.6, 0.05), mat("#9aa5ad"));
      leg.position.set(s * 0.8, 0.8, 0); wb.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.6), mat("#5b6670"));
      foot.position.set(s * 0.8, 0.05, 0); wb.add(foot);
    }
    c.g.add(wb);
    c.col.addCircle(5.6, -4.1, 0.75);
    // the mezzanine in the north-east corner, a ladder up, and the red slide down to the floor
    const wood = mat("#a8784f"), steel = mat("#2f3a40"), red = mat("#d7372f");
    c.M.add("mezzanine", wood, boxGeo(3.4, 0.18, 3.4, 9.3, 2.5, -6.3));
    c.M.add("mezzanine-edge", steel, boxGeo(3.4, 0.22, 0.08, 9.3, 2.48, -4.6), false);
    for (const [px, pz] of [[7.7, -4.7], [10.9, -4.7], [7.7, -7.8]]) { c.M.add("mezzanine-post", steel, cylGeo(0.07, 0.07, 2.5, px, 1.25, pz, 8)); c.col.addCircle(px, pz, 0.15); }
    for (const [x1, x2] of [[7.6, 8.9], [9.9, 11]]) {
      c.M.add("rail", steel, boxGeo(x2 - x1, 0.05, 0.05, (x1 + x2) / 2, 3.45, -4.62), false);
      for (let bx = x1 + 0.05; bx <= x2; bx += 0.32) c.M.add("rail", steel, boxGeo(0.03, 0.85, 0.03, bx, 3.02, -4.62), false);
    }
    for (const [z1, z2] of [[-8, -6.95], [-5.85, -4.6]]) {
      c.M.add("rail", steel, boxGeo(0.05, 0.05, z2 - z1, 7.62, 3.45, (z1 + z2) / 2), false);
      for (let bz = z1 + 0.05; bz <= z2; bz += 0.32) c.M.add("rail", steel, boxGeo(0.03, 0.85, 0.03, 7.62, 3.02, bz), false);
    }
    for (const lz of [-6.8, -6.0]) c.M.add("ladder", steel, boxGeo(0.06, 2.75, 0.06, 7.35, 1.37, lz), false);
    for (let ly = 0.3; ly < 2.6; ly += 0.33) c.M.add("ladder", steel, boxGeo(0.06, 0.04, 0.8, 7.35, ly, -6.4), false);
    c.col.addBox(7.35, -6.4, 0.4, 1);
    const top = { y: 2.52, z: -4.6 }, end = { y: 0.4, z: -0.95 }, sx = 9.4;
    // the stairs up to the mezzanine are solid (nobody climbs them)
    c.col.addBox(sx, (top.z + end.z) / 2 + 0.3, 1.1, end.z - top.z + 0.7);
    const ang = Math.atan2(top.y - end.y, end.z - top.z), len = Math.hypot(top.y - end.y, end.z - top.z);
    const chute = (g: THREE.BufferGeometry) => g.rotateX(ang).translate(sx, (top.y + end.y) / 2, (top.z + end.z) / 2);
    c.M.add("slide", red, chute(boxGeo(0.9, 0.06, len, 0, 0, 0)));
    for (const s of [-1, 1]) c.M.add("slide", red, chute(boxGeo(0.07, 0.32, len, s * 0.45, 0.14, 0)));
    c.M.add("slide", red, boxGeo(0.9, 0.06, 0.8, sx, end.y - 0.02, end.z + 0.4));
    for (const s of [-1, 1]) c.M.add("slide", red, boxGeo(0.07, 0.3, 0.8, sx + s * 0.45, end.y + 0.12, end.z + 0.4));
    for (const [lz, lh] of [[-2.8, 1.45], [-0.6, 0.4]]) for (const s of [-1, 1]) c.M.add("slide-leg", steel, cylGeo(0.04, 0.04, lh, sx + s * 0.38, lh / 2, lz, 6), false);
    c.col.addBox(sx, -2.6, 1.1, 4.2);
    sign(c, "Sproutly", 9.3, 3.7, -c.d / 2 + 0.2, 2.4, "#2f7a4a", "#f4ffe8");
    // under the mezzanine: a low shelf with a row of cactus pots (they text "Water me!" when the launch crashes)
    c.M.add("shelf-low", wood, boxGeo(0.5, 0.9, 2.6, 10.7, 0.45, -6.4)); c.col.addBox(10.7, -6.4, 0.5, 2.6);
    for (let i = 0; i < 6; i++) cactus(c, 10.7, -7.4 + i * 0.4, 0.9);
    // the long work table: laptops, phones and mugs, stools on both sides
    c.M.add("table-top", mat("#e3cfa8"), boxGeo(3.6, 0.07, 1.1, 4.6, 0.76, 2.2));
    for (const [lx, lz] of [[-1.65, -0.45], [1.65, -0.45], [-1.65, 0.45], [1.65, 0.45]]) c.M.add("table-leg", steel, boxGeo(0.06, 0.74, 0.06, 4.6 + lx, 0.37, 2.2 + lz), false);
    c.col.addBox(4.6, 2.2, 3.6, 1.1);
    for (const [lx, lz, open] of [[3.5, 1.95, true], [5.7, 2.45, true], [4.6, 2.5, false]] as [number, number, boolean][]) laptop(c, lx, lz, open ? 0 : Math.PI, open);
    for (const [px, pz] of [[3.0, 2.5], [6.2, 1.9]]) c.M.add("phone", mat("#1d1d1d"), boxGeo(0.08, 0.012, 0.15, px, 0.8, pz), false);
    for (const [mx, mz, mc] of [[4.0, 2.55, "#ffffff"], [5.2, 1.8, "#e8a33d"]] as [number, number, string][]) c.M.add("mug-" + mc, mat(mc), cylGeo(0.05, 0.045, 0.1, mx, 0.85, mz, 8), false);
    for (const sx2 of [3.4, 4.6, 5.8]) for (const sz of [1.3, 3.1]) {
      c.M.add("stool", mat("#3f8f8f"), cylGeo(0.2, 0.2, 0.06, sx2, 0.62, sz, 10));
      c.M.add("stool-leg", steel, cylGeo(0.03, 0.05, 0.6, sx2, 0.3, sz, 6), false);
      c.col.addCircle(sx2, sz, 0.22);
    }
    // the coffee bar along the east wall
    counter(c, 10.45, 3.7, 0.9, 3.4, "#2f7a4a", "#e8e2d6");
    c.M.add("coffee-machine", mat("#c0c4c8"), boxGeo(0.55, 0.65, 0.5, 10.5, 1.4, 2.6));
    c.M.add("coffee-machine-2", mat("#2b2b2b"), boxGeo(0.57, 0.1, 0.52, 10.5, 1.76, 2.6));
    for (let i = 0; i < 4; i++) c.M.add("mug-#ffffff", mat("#ffffff"), cylGeo(0.05, 0.045, 0.1, 10.4, 1.14, 3.4 + i * 0.2, 8), false);
    for (let i = 0; i < 5; i++) c.M.add("goods-" + ["#e63946", "#ffbe0b", "#8ab17d"][i % 3], mat(["#e63946", "#ffbe0b", "#8ab17d"][i % 3], { flat: true }), new THREE.SphereGeometry(0.08, 6, 5).translate(10.4 + (i % 2) * 0.12 - 0.06, 1.16 + Math.floor(i / 2) * 0.05, 4.7 + (i % 3) * 0.1), false);
    sign(c, "Coffee · Kombucha · Good vibes", c.w / 2 - 0.12, 2.6, 3.7, 2.4, "#fffaf0", "#2f7a4a", -Math.PI / 2);
    // the ping-pong table
    c.M.add("pingpong", mat("#2e6b52"), boxGeo(2.74, 0.06, 1.52, -5.2, 0.76, 2.4));
    c.M.add("pingpong-line", mat("#ffffff"), boxGeo(2.74, 0.005, 0.03, -5.2, 0.795, 2.4), false);
    c.M.add("pingpong-net", mat("#f4f4f4", { transparent: 0.7 }), boxGeo(0.02, 0.16, 1.62, -5.2, 0.87, 2.4), false);
    for (const [lx, lz] of [[-1.2, -0.6], [1.2, -0.6], [-1.2, 0.6], [1.2, 0.6]]) c.M.add("table-leg", steel, boxGeo(0.06, 0.74, 0.06, -5.2 + lx, 0.37, 2.4 + lz), false);
    for (const [px, pz, pc] of [[-6.1, 2.0, "#d7372f"], [-4.4, 2.9, "#2b2b2b"]] as [number, number, string][]) c.M.add("paddle-" + pc, mat(pc), cylGeo(0.09, 0.09, 0.02, px, 0.8, pz, 10), false);
    c.col.addBox(-5.2, 2.4, 2.8, 1.6);
    // the printer by the front wall, Wi-Fi asleep on a cushion beside it
    c.M.add("printer", mat("#d9dde2"), boxGeo(1, 0.95, 0.8, -8.4, 0.48, 7.35)); c.col.addBox(-8.4, 7.35, 1, 0.8);
    c.M.add("printer-top", mat("#5b6670"), boxGeo(0.8, 0.06, 0.7, -8.4, 0.98, 7.35), false);
    c.M.add("paper", mat("#ffffff"), boxGeo(0.42, 0.02, 0.3, -8.35, 1.02, 7.3), false);
    wifiDog(c, -6.9, 6.3, -0.35);
    c.col.addCircle(-6.9, 6.3, 0.6);
    // the clock on the west wall, plants in pots and hanging from the ceiling, pendant lamps
    wallPanel(c, wallClock(), -c.w / 2 + 0.06, 3, -3.6, 0.7, 0.7, Math.PI / 2);
    plant(c, -10.3, 6.9, 1.2); plant(c, 10.3, 6.9, 1.1); plant(c, -0.9, -7.2, 1.3); plant(c, -10.3, -7.2, 1);
    for (const [hx, hz] of [[-2.6, -2.4], [-9, -2.2], [6.8, -2.2], [-0.4, -6.6], [7.4, 5.2], [-7.6, 5.4]] as [number, number][]) hangingPlant(c, hx, hz);
    for (const [lx, lz] of [[-6.5, -2], [-1.4, -1], [4.6, 2.2], [-5.2, 2.4]] as [number, number][]) lamp(c, lx, lz, 3.5);
  }, [{ npc: "tyler", x: 2.2, z: -3.75, rot: 0 }], { floorKind: "stone", accent: "#2f7a4a", warm: true }),
};

// ---------------------------------------------------------------------------
// Sproutly's props

/** Exposed brick over a wall (`rotY` 0: the back wall, facing +z), drawn once and tiled. */
let brickTexture: THREE.CanvasTexture | null = null;
function brickWall(c: Ctx, x: number, z: number, w: number, rotY: number) {
  if (!brickTexture) {
    brickTexture = canvasTex(256, 128, (k) => {
      k.fillStyle = "#cdbfae"; k.fillRect(0, 0, 256, 128);
      const cols = ["#b5654a", "#a95a42", "#bf7056", "#9e5440", "#b86a4f"];
      for (let row = 0; row < 8; row++) for (let i = -1; i < 5; i++) {
        k.fillStyle = cols[(row * 3 + i * 7 + 10) % cols.length];
        k.fillRect(i * 64 + (row % 2) * 32 + 2, row * 16 + 2, 60, 12);
      }
    });
    brickTexture.wrapS = brickTexture.wrapT = THREE.RepeatWrapping;
  }
  const t = brickTexture.clone();
  t.needsUpdate = true;
  t.repeat.set(w / 2.4, WALL_H / 1.2);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, WALL_H), new THREE.MeshLambertMaterial({ map: t }));
  m.position.set(x, WALL_H / 2, z); m.rotation.y = rotY;
  m.receiveShadow = true;
  c.g.add(m);
}
function factoryWindow(c: Ctx, x: number, w: number, h: number, y: number) {
  const z = -c.d / 2 + 0.05;
  c.M.add("win-#bfe3f7", mat("#bfe3f7", { emissive: "#4d7a90" }), boxGeo(w, h, 0.05, x, y, z), false);
  for (let k = 0; k <= 4; k++) c.M.add("window-steel", mat("#2f3a40"), boxGeo(0.06, h, 0.08, x - w / 2 + (k * w) / 4, y, z + 0.03), false);
  for (let k = 0; k <= 2; k++) c.M.add("window-steel", mat("#2f3a40"), boxGeo(w, 0.06, 0.08, x, y - h / 2 + (k * h) / 2, z + 0.03), false);
}
function beanbag(c: Ctx, x: number, z: number, color: string) {
  c.M.add("beanbag-" + color, mat(color), new THREE.SphereGeometry(0.6, 12, 9).scale(1, 0.62, 1).translate(x, 0.36, z));
  c.M.add("beanbag-" + color, mat(color), new THREE.SphereGeometry(0.42, 10, 7).scale(1, 0.75, 0.6).translate(x, 0.62, z - 0.3));
  c.col.addCircle(x, z, 0.6);
}
function cactus(c: Ctx, x: number, z: number, y: number) {
  c.M.add("pot", mat("#b86b4b"), cylGeo(0.13, 0.1, 0.18, x, y + 0.09, z, 8), false);
  c.M.add("cactus", mat("#3f8a4f"), cylGeo(0.07, 0.08, 0.32, x, y + 0.34, z, 8), false);
  c.M.add("cactus", mat("#3f8a4f"), boxGeo(0.12, 0.04, 0.04, x, y + 0.36, z + 0.05), false);
  c.M.add("cactus", mat("#3f8a4f"), cylGeo(0.03, 0.03, 0.1, x, y + 0.42, z + 0.11, 6), false);
}
function laptop(c: Ctx, x: number, z: number, rotY: number, open: boolean) {
  c.M.add("laptop", mat("#9aa5ad"), boxGeo(0.38, 0.025, 0.26, 0, 0.8, 0).rotateY(rotY).translate(x, 0, z), false);
  if (!open) return;
  c.M.add("laptop", mat("#9aa5ad"), boxGeo(0.38, 0.25, 0.02, 0, 0.93, -0.13).rotateY(rotY).translate(x, 0, z), false);
  c.M.add("screen", mat("#bfe8c8", { emissive: "#2c5a3a" }), boxGeo(0.34, 0.21, 0.005, 0, 0.93, -0.118).rotateY(rotY).translate(x, 0, z), false);
}
function hangingPlant(c: Ctx, x: number, z: number) {
  c.M.add("hanging-cord", mat("#3b3b3b"), cylGeo(0.01, 0.01, 1, x, WALL_H - 0.5, z, 4), false);
  c.M.add("pot-hanging", mat("#e8e2d6"), cylGeo(0.22, 0.16, 0.24, x, WALL_H - 1.1, z, 10), false);
  c.M.add("leaves", mat("#4c8c3c", { flat: true }), new THREE.IcosahedronGeometry(0.28, 0).scale(1, 0.7, 1).translate(x, WALL_H - 0.92, z), false);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + x;
    const l = 0.45 + ((k * 7 + Math.round(z * 3)) % 3) * 0.18;
    c.M.add("leaves-trail", mat("#6fae4f", { flat: true }), boxGeo(0.07, l, 0.07, x + Math.cos(a) * 0.19, WALL_H - 1.2 - l / 2 + 0.1, z + Math.sin(a) * 0.19), false);
  }
}
/** The plant-care app on the big screen: a phone with a happy plant, a water gauge and a growth chart (no words). */
function appScreen() {
  return canvasTex(512, 288, (x) => {
    x.fillStyle = "#16352a"; x.fillRect(0, 0, 512, 288);
    x.fillStyle = "#f4ffe8"; roundRect(x, 40, 22, 140, 244, 22); x.fill();
    x.fillStyle = "#cfe9c0"; roundRect(x, 54, 50, 112, 112, 14); x.fill();
    x.fillStyle = "#c56f4c"; x.fillRect(92, 118, 36, 32);
    x.fillStyle = "#3f8f4f";
    for (const [cx, cy, r] of [[110, 98, 20], [92, 88, 14], [128, 86, 15], [110, 76, 12]]) { x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = "#1d1d1d"; for (const s of [-1, 1]) { x.beginPath(); x.arc(110 + s * 7, 100, 2.5, 0, Math.PI * 2); x.fill(); }
    x.strokeStyle = "#1d1d1d"; x.lineWidth = 2; x.beginPath(); x.arc(110, 104, 6, 0.2, Math.PI - 0.2); x.stroke();
    for (let i = 0; i < 3; i++) { x.fillStyle = i < 2 ? "#4aa3df" : "#d6e3ea"; roundRect(x, 58 + i * 36, 178, 30, 14, 7); x.fill(); }
    x.fillStyle = "#2f7a4a"; roundRect(x, 60, 214, 100, 30, 15); x.fill();
    x.fillStyle = "#24493b"; roundRect(x, 214, 30, 262, 150, 16); x.fill();
    x.strokeStyle = "#7fd17a"; x.lineWidth = 6; x.lineJoin = "round"; x.beginPath();
    [[236, 160], [276, 146], [316, 150], [356, 118], [396, 108], [436, 70], [456, 56]].forEach(([px, py], i) => i ? x.lineTo(px, py) : x.moveTo(px, py));
    x.stroke();
    for (let i = 0; i < 4; i++) { x.fillStyle = ["#7fd17a", "#4aa3df", "#f2c14e", "#e57b5a"][i]; roundRect(x, 214 + i * 68, 200, 56, 56, 12); x.fill(); }
  });
}
/** The wall of sticky notes: rows of yellow, pink, green, blue and orange squares with scribbles, tape and arrows. */
function stickyNotes() {
  return canvasTex(1024, 412, (x) => {
    x.fillStyle = "#f4f1ea"; x.fillRect(0, 0, 1024, 412);
    const cols = ["#ffe066", "#ff9fb2", "#a8e6a1", "#9fd3f2", "#ffbe76", "#ffe066"];
    let seed = 7;
    const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
    for (let col = 0; col < 4; col++) {
      x.fillStyle = ["#2f7a4a", "#d7372f", "#4a7bb7", "#e8a33d"][col]; x.fillRect(24 + col * 250, 16, 200, 14);
      for (let row = 0; row < 4; row++) for (let k = 0; k < 3; k++) {
        if (rnd() < 0.18) continue;
        const px = 30 + col * 250 + k * 66, py = 46 + row * 90;
        x.save(); x.translate(px + 28, py + 30); x.rotate((rnd() - 0.5) * 0.25);
        x.fillStyle = "rgba(0,0,0,0.12)"; x.fillRect(-26, -26, 58, 58);
        x.fillStyle = cols[Math.floor(rnd() * cols.length)]; x.fillRect(-28, -28, 56, 56);
        x.strokeStyle = "rgba(40,40,60,0.55)"; x.lineWidth = 3; x.lineCap = "round";
        for (let l = 0; l < 3; l++) { x.beginPath(); x.moveTo(-20, -14 + l * 13); x.lineTo(-20 + 12 + rnd() * 26, -14 + l * 13 + (rnd() - 0.5) * 3); x.stroke(); }
        x.restore();
      }
    }
    x.strokeStyle = "#d7372f"; x.lineWidth = 5; x.beginPath(); x.moveTo(470, 200); x.quadraticCurveTo(500, 170, 540, 196); x.stroke();
    x.beginPath(); x.moveTo(530, 186); x.lineTo(542, 198); x.lineTo(526, 204); x.stroke();
  });
}
/** The harbor through Emily's window: the sea, a sailboat and the lighthouse. */
function harborView() {
  return canvasTex(352, 224, (x) => {
    const sky = x.createLinearGradient(0, 0, 0, 130); sky.addColorStop(0, "#8fc9ec"); sky.addColorStop(1, "#d9eef7");
    x.fillStyle = sky; x.fillRect(0, 0, 352, 130);
    x.fillStyle = "#ffffff"; for (const [cx, cy] of [[70, 40], [96, 34], [250, 56], [272, 50]]) { x.beginPath(); x.arc(cx, cy, 16, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = "#3d8fb5"; x.fillRect(0, 130, 352, 94);
    x.fillStyle = "#5aa9c9"; for (let i = 0; i < 9; i++) x.fillRect((i * 47) % 340, 150 + (i % 4) * 16, 26, 4);
    x.fillStyle = "#8d8f93"; x.beginPath(); x.ellipse(290, 134, 42, 12, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = "#f5f5f0"; x.fillRect(280, 66, 18, 64);
    x.fillStyle = "#c8392f"; x.fillRect(280, 84, 18, 10); x.fillRect(280, 108, 18, 10); x.fillRect(277, 58, 24, 9);
    x.fillStyle = "#e45b4f"; x.fillRect(96, 156, 52, 10);
    x.fillStyle = "#ffffff"; x.beginPath(); x.moveTo(122, 154); x.lineTo(122, 104); x.lineTo(150, 152); x.closePath(); x.fill();
  });
}
/** Tyler's whiteboard: three boxes joined by arrows (no words). */
function whiteboardPlan() {
  return canvasTex(512, 304, (x) => {
    x.fillStyle = "#fbfbf7"; x.fillRect(0, 0, 512, 304);
    x.lineWidth = 6; x.lineJoin = "round"; x.lineCap = "round";
    const boxes: [number, number, string][] = [[40, 60, "#2f7a4a"], [196, 150, "#4a7bb7"], [352, 60, "#d7372f"]];
    for (const [bx, by, bc] of boxes) {
      x.strokeStyle = bc; x.strokeRect(bx, by, 120, 80);
      x.lineWidth = 4; for (let l = 0; l < 2; l++) { x.beginPath(); x.moveTo(bx + 18, by + 28 + l * 24); x.lineTo(bx + 90 - l * 22, by + 28 + l * 24); x.stroke(); }
      x.lineWidth = 6;
    }
    x.strokeStyle = "#333";
    for (const [x1, y1, x2, y2] of [[160, 110, 196, 170], [316, 170, 352, 110]]) {
      x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
      const a = Math.atan2(y2 - y1, x2 - x1);
      x.beginPath(); x.moveTo(x2, y2); x.lineTo(x2 - 16 * Math.cos(a - 0.5), y2 - 16 * Math.sin(a - 0.5)); x.moveTo(x2, y2); x.lineTo(x2 - 16 * Math.cos(a + 0.5), y2 - 16 * Math.sin(a + 0.5)); x.stroke();
    }
  });
}
function wallClock() {
  return canvasTex(128, 128, (x) => {
    x.fillStyle = "#ffffff"; x.beginPath(); x.arc(64, 64, 60, 0, Math.PI * 2); x.fill();
    x.lineWidth = 7; x.strokeStyle = "#2f3a40"; x.stroke();
    x.lineCap = "round"; x.lineWidth = 6; x.beginPath(); x.moveTo(64, 64); x.lineTo(64, 30); x.stroke();
    x.lineWidth = 4; x.beginPath(); x.moveTo(64, 64); x.lineTo(92, 74); x.stroke();
    x.fillStyle = "#2f3a40"; for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.fillRect(64 + Math.cos(a) * 48 - 2, 64 + Math.sin(a) * 48 - 2, 4, 4); }
  });
}
/** Wi-Fi, the scruffy gray terrier, asleep on a cushion (`rotY` turns her; she faces local +x). She breathes
 *  slowly, her tail twitches now and then, and a "z" floats up. */
function wifiDog(c: Ctx, x: number, z: number, rotY: number) {
  const g = new THREE.Group();
  g.position.set(x, 0, z); g.rotation.y = rotY;
  const add = (geo: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Object3D = g) => { const me = new THREE.Mesh(geo, m); me.castShadow = true; parent.add(me); return me; };
  add(new THREE.CylinderGeometry(0.55, 0.5, 0.14, 16).translate(0, 0.07, 0), mat("#5b7fa6"));
  add(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 16).translate(0, 0.16, 0), mat("#a9c1da"));
  const fur = mat("#8e9196", { flat: true }), dark = mat("#6f7277", { flat: true }), light = mat("#b4b6b9", { flat: true }), black = mat("#1d1d1d");
  // the body breathes (scaled from its belly), the head rests on the front paws
  const body = new THREE.Group(); body.position.set(-0.05, 0.18, 0); g.add(body);
  add(new THREE.BoxGeometry(0.6, 0.24, 0.32).translate(0, 0.12, 0), fur, body);
  const tufts: [number, number, number, number][] = [[-0.2, 0.25, 0.1, 0.1], [0, 0.26, -0.08, 0.09], [0.16, 0.25, 0.09, 0.08], [-0.26, 0.2, -0.14, 0.09], [0.08, 0.18, 0.17, 0.08], [-0.1, 0.15, -0.17, 0.08]];
  tufts.forEach(([tx, ty, tz, s], i) => add(new THREE.BoxGeometry(s, s * 0.8, s).rotateY(i * 0.7).translate(tx, ty, tz), i % 2 ? dark : light, body));
  add(new THREE.BoxGeometry(0.2, 0.18, 0.12).translate(-0.22, 0.09, 0.2), fur, body); // the hind leg, tucked in
  const head = new THREE.Group(); head.position.set(0.36, 0.2, 0.02); g.add(head);
  add(new THREE.BoxGeometry(0.22, 0.19, 0.22).translate(0, 0.08, 0), fur, head);
  add(new THREE.BoxGeometry(0.13, 0.1, 0.13).translate(0.16, 0.03, 0), light, head); // the snout
  add(new THREE.BoxGeometry(0.1, 0.06, 0.15).translate(0.17, -0.02, 0), light, head); // the beard
  add(new THREE.BoxGeometry(0.04, 0.035, 0.05).translate(0.235, 0.06, 0), black, head); // the nose
  for (const s of [-1, 1]) {
    add(new THREE.BoxGeometry(0.06, 0.012, 0.012).translate(0.1, 0.11, s * 0.06), black, head); // closed eyes
    add(new THREE.BoxGeometry(0.05, 0.03, 0.04).translate(0.1, 0.15, s * 0.07), light, head); // eyebrows
    add(new THREE.BoxGeometry(0.08, 0.03, 0.07).rotateX(s * 0.5).translate(-0.02, 0.18, s * 0.1), dark, head); // folded ears
    add(new THREE.BoxGeometry(0.2, 0.06, 0.07).translate(0.42, 0.21, s * 0.08), fur); // front paws
  }
  const tail = new THREE.Group(); tail.position.set(-0.35, 0.36, 0); g.add(tail);
  add(new THREE.BoxGeometry(0.06, 0.16, 0.06).rotateZ(0.5).translate(-0.04, 0.07, 0), dark, tail);
  // the "z" she breathes out
  const zs = [0, 0.5].map(() => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture("z", { bg: "rgba(0,0,0,0)", fg: "#4a7bb7", w: 64, h: 64 }), transparent: true, depthWrite: false }));
    s.scale.set(0.16, 0.16, 1);
    c.g.add(s);
    return s;
  });
  c.g.add(g);
  const hx = x + Math.cos(rotY) * 0.42, hz = z - Math.sin(rotY) * 0.42;
  c.anim.push((t) => {
    const b = Math.sin(t * 1.6);
    body.scale.set(1, 1 + b * 0.05, 1 + b * 0.025);
    head.position.y = 0.2 + b * 0.008;
    tail.rotation.x = Math.sin(t * 9) * Math.max(0, Math.sin(t * 0.7) - 0.85) * 4;
    zs.forEach((s, i) => {
      const p = (t * 0.28 + i * 0.5) % 1;
      s.position.set(hx + p * 0.15, 0.6 + p * 0.55, hz - p * 0.12);
      (s.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) * 0.85;
      s.scale.setScalar(0.12 + p * 0.1);
    });
  });
}

const cache = new Map<string, Interior>();
export function getInterior(loc: string): Interior | null {
  if (cache.has(loc)) return cache.get(loc)!;
  const b = B[loc];
  if (!b) return null;
  const it = b();
  cache.set(loc, it);
  return it;
}
export const INTERIOR_IDS = Object.keys(B);
