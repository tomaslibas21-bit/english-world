// The player uses height-aware pieces derived from each zone's collision footprints. Render geometry supplies
// heights for older 2D colliders. Navigation, the camera's occlusion field and vehicle collision retain the
// original footprints. Hop supplies the feet height at runtime, so the same top works for any jump tier.
import * as THREE from "three";
import type { AABB, Colliders } from "./world/util";
import { triOverlapsRect } from "./occlusion";
import { Hop } from "./movement";
import { pushOutOfBox } from "./rides/drive";
import { orientedBoxDistance } from "./world/util";

/** Bench height, used by the interaction HUD to distinguish standing up high. */
export const LAND = 0.62;
/** The high jump's gain from flat ground. */
export const CLIMB = Hop.TOP;
/** A rise this small is walked up from the ground without a jump (m): a kerb, a terrace's boards. */
export const STEP = 0.12;
/** Up on something, only this much is walked up (m): a hood's gentle slope, not a windshield. */
export const SLOPE = 0.07;
/** Floating point tolerance when a jump reaches a surface. */
export const TOE = 1e-5;
/** Triangles that start above this (m) are over the thing, not part of it, unless they sit on it (within SIT of its
 *  top: a car's roof on its windows, and then over what of it is less than GAP under them); tops under FLOOR are the
 *  ground's own. */
const LOW = 1.3, FLOOR = 0.1, SIT = 0.2, GAP = 0.9;
/** Standing clearance and the minimum two-dimensional footprint for the player's feet. */
const HEAD = 1.95, STEEP = 0.5, FOOT = 0.24;
/** How much of a cell's side a triangle may touch without counting (a fraction of the cell). */
const EDGE = 0.1;
/** How far past a collider's edge what is built in it is followed (m): a seat wider than its collider. */
const GROW = 0.5;

/** `wall`: never stood on, a wall to feet below its top (what is too high, or has no room over it under a roof).
 *  A finite wall top is clearance only: a rail, a bollard, or the wall beneath a deck.
 *  `deck`: a roof one can stand on (a shelter's, a stall's): no wall to anyone, walked under and jumped up through,
 *  landed on from above. */
export interface Piece extends Box {
  top: number;
  wall?: boolean;
  deck?: boolean;
  bottom?: number;
  heading?: number;
  lowCeilings?: Box[];
}
type Box = Pick<AABB, "minX" | "maxX" | "minZ" | "maxZ">;

type Run = Piece & { i0: number; i1: number; low: number };
function joins(a: Run, low: number, top: number) {
  return (a.low === low && a.top === top) || Math.max(a.top, top) - Math.min(a.low, low) < 0.04;
}

function oriented(b: Piece) {
  return { x: (b.minX + b.maxX) / 2, z: (b.minZ + b.maxZ) / 2, hw: (b.maxX - b.minX) / 2,
    hl: (b.maxZ - b.minZ) / 2, heading: b.heading! };
}

function within(b: Box, x: number, z: number, margin = 0) {
  return x > b.minX - margin && x < b.maxX + margin && z > b.minZ - margin && z < b.maxZ + margin;
}

function overlapsBody(b: Piece, x: number, z: number, radius: number) {
  if (b.heading !== undefined) return orientedBoxDistance(oriented(b), x, z) < radius;
  const dx = x - Math.max(b.minX, Math.min(x, b.maxX)), dz = z - Math.max(b.minZ, Math.min(z, b.maxZ));
  return dx * dx + dz * dz < radius * radius;
}

function blocksAt(b: Piece, feet: number, reach: number) {
  return !b.deck && b.top > reach && (b.bottom === undefined || b.bottom < feet + HEAD - TOE);
}

export type LedgeSource = Box | Colliders["circles"][number];
export interface LedgeAudit {
  surface(source: LedgeSource, area: Piece): void;
  piece(source: LedgeSource, piece: Piece): void;
  excluded(source: LedgeSource, reason: string): void;
}

export interface LedgeOptions {
  /** Optional geometry observations for the landing tests, before cells are combined into pieces. */
  audit?: LedgeAudit;
  /** The last part of a sliced build in slices, too (else it is one piece: a fifth of a second for a town). */
  steps?: boolean;
  /** Leave this object (and what it holds) out: what moves. */
  skip?: (o: THREE.Object3D) => boolean;
  /** What is thin and looked through (a stall's awning, a palapa's thatch): never a top, only a roof over what stands
   *  under it. */
  thin?: (o: THREE.Object3D) => boolean;
  /** Height limit for specialized scenery scans, such as hulls on the beach. */
  maxTop?: number;
  /** A coarser grid for isolated scenery with sloping faces, such as lanchas on the sand. */
  sampleCell?: number;
}

/** These footprints keep their ordinary collision, regardless of the player's jump height. */
export function ledgeExclusion(c: { tag?: string; npc?: string; extra?: boolean }): string | undefined {
  if (c.npc || c.extra) return "person";
  switch (c.tag) {
    case "sea": return "water boundary";
    case "edge": case "town-edge": case "cove-edge": return "zone boundary";
    case "building": return "building shell";
    case "cove-rock": case "ring-wall": case "ring-edge": return "separate cave collision";
    case "sign": return "sign or ad stand";
    case "pool-rim": return "pool boundary";
  }
}

/** Sampler diagnostics for one footprint. */
export interface Thing { x: number; z: number; w: number; d: number; tag?: string; split: boolean; cap: number; low: number; high: number; walls: number; cells: number; decks: number; vault?: number }

/** The ledge grid follows candidate colliders and roofs, including features outside the camera field. */
export function ledgeGrid(col: Colliders, cell = 0.125) {
  const boxes = col.boxes.filter((b) => !b.split && !ledgeExclusion({ tag: b.tag }));
  const circles = col.circles.filter((c) => !c.split && !ledgeExclusion(c));
  const listed = col.roofs ?? [];
  if (!boxes.length && !circles.length && !listed.length) return;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const b of listed) { x0 = Math.min(x0, b.minX); x1 = Math.max(x1, b.maxX); z0 = Math.min(z0, b.minZ); z1 = Math.max(z1, b.maxZ); }
  for (const b of boxes) { x0 = Math.min(x0, b.minX); x1 = Math.max(x1, b.maxX); z0 = Math.min(z0, b.minZ); z1 = Math.max(z1, b.maxZ); }
  for (const c of circles) { x0 = Math.min(x0, c.x - c.r); x1 = Math.max(x1, c.x + c.r); z0 = Math.min(z0, c.z - c.r); z1 = Math.max(z1, c.z + c.r); }
  x0 = Math.floor(x0) - 2; z0 = Math.floor(z0) - 2;
  const nx = Math.ceil((x1 + 2 - x0) / cell), nz = Math.ceil((z1 + 2 - z0) / cell);
  return { boxes, circles, listed, x0, z0, nx, nz, cell };
}

export class Ledges {
  pieces: Piece[] = [];
  /** Every collider looked at, split or not. */
  things: Thing[] = [];
  /** Pieces that come and go (a car that has stopped): asked for at each look-up. */
  dynamic: ((x: number, z: number) => Piece[]) | null = null;
  private buckets = new Map<number, Piece[]>();
  private static readonly B = 4;

  private fixedAt(x: number, z: number) {
    return this.buckets.get(Math.floor(x / Ledges.B) * 4096 + Math.floor(z / Ledges.B)) ?? NONE;
  }

  /** The pieces around (x, z). */
  private near(x: number, z: number): Piece[] {
    const fixed = this.fixedAt(x, z);
    const more = this.dynamic?.(x, z);
    return more?.length ? (fixed.length ? fixed.concat(more) : more) : fixed;
  }

  /** Airborne comparisons only need numerical tolerance. On foot, allow curbs and shallow slopes. */
  private static rise(feet: number, air: boolean) { return air ? TOE : feet < 0.2 ? STEP : SLOPE; }

  static restore(pieces: readonly Piece[], things: Thing[]) {
    const ledges = new Ledges();
    for (const piece of pieces) ledges.add(piece);
    ledges.things = things;
    ledges.ready = true;
    return ledges;
  }

  /** Check a floor handback against the same wall and support rules as ordinary walking. */
  static keepsFloor(b: Piece, x: number, z: number, r: number, feet: number) {
    const reach = feet + Ledges.rise(feet, false);
    if (blocksAt(b, feet, reach)) return !overlapsBody(b, x, z, r);
    return Math.abs(b.top - feet) <= 0.02 || !Ledges.supports(b, x, z, reach);
  }

  fixedKeepsFloor(x: number, z: number, r: number, feet: number) {
    for (const b of this.fixedAt(x, z)) if (!Ledges.keepsFloor(b, x, z, r, feet)) return false;
    return true;
  }

  add(p: Piece) {
    this.pieces.push(p);
    const B = Ledges.B;
    // (in every bucket within reach of it, so one look-up finds whatever the player can touch)
    const pad = 1 + (p.heading === undefined ? 0 : Math.hypot(p.maxX - p.minX, p.maxZ - p.minZ) / 2);
    for (let i = Math.floor((p.minX - pad) / B); i <= Math.floor((p.maxX + pad) / B); i++) for (let k = Math.floor((p.minZ - pad) / B); k <= Math.floor((p.maxZ + pad) / B); k++) {
      const key = i * 4096 + k;
      let l = this.buckets.get(key);
      if (!l) this.buckets.set(key, (l = []));
      l.push(p);
    }
  }

  /** Unregisters scenery that has left its place, such as a boat launching from the beach. */
  remove(pieces: readonly Piece[]) {
    if (!pieces.length) return;
    const gone = new Set(pieces);
    this.pieces = this.pieces.filter((p) => !gone.has(p));
    for (const [key, list] of this.buckets) {
      const remaining = list.filter((p) => !gone.has(p));
      if (remaining.length === 0) this.buckets.delete(key);
      else if (remaining.length !== list.length) this.buckets.set(key, remaining);
    }
  }

  /** Pushes a circle of radius `r` whose feet are `feet` m up out of every piece that stands higher than they can step
   *  (in the air: than their feet, give or take a toe). */
  resolve(p: { x: number; z: number }, r: number, feet: number, air: boolean) {
    const reach = feet + Ledges.rise(feet, air);
    for (let iter = 0; iter < 2; iter++) for (const b of this.near(p.x, p.z)) {
      if (!blocksAt(b, feet, reach)) continue;
      if (b.heading !== undefined) {
        const { x, z, heading, hl, hw } = oriented(b);
        pushOutOfBox(p, r, x, z, heading, hl, hw);
        continue;
      }
      const cx = Math.max(b.minX, Math.min(p.x, b.maxX)), cz = Math.max(b.minZ, Math.min(p.z, b.maxZ));
      const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
      if (d2 >= r * r) continue;
      if (d2 > 1e-9) { const d = Math.sqrt(d2); p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; }
      else {
        const left = p.x - b.minX, right = b.maxX - p.x, top = p.z - b.minZ, bottom = b.maxZ - p.z, m = Math.min(left, right, top, bottom);
        if (m === left) p.x = b.minX - r; else if (m === right) p.x = b.maxX + r; else if (m === top) p.z = b.minZ - r; else p.z = b.maxZ + r;
      }
    }
  }

  /** Cinematic rooms add solid furniture to a room that already has ledges. A correction by one
   * can put the player through the other. Advance in small steps and keep the last clear position. */
  moveInside(col: Colliders, from: THREE.Vector3, p: THREE.Vector3, r: number, feet: number, air: boolean) {
    const n = Math.max(1, Math.ceil(Math.hypot(p.x - from.x, p.z - from.z) / 0.1));
    const dx = (p.x - from.x) / n, dz = (p.z - from.z) / n;
    let x = from.x, z = from.z;
    for (let i = 0; i < n; i++) {
      p.x = x + dx; p.z = z + dz;
      col.resolve(p, r, true);
      this.resolve(p, r, feet, air);
      if (p.x !== x + dx || p.z !== z + dz) {
        const a = p.x, b = p.z;
        col.resolve(p, r, true);
        if (Math.hypot(p.x - a, p.z - b) > 0.001 || Math.hypot(p.x - x, p.z - z) > r) {
          p.x = x; p.z = z;
          // A saved place or a conversation can start inside the added furniture. Let it out.
          if (i || air) break;
          const free = (a: number, b: number) => {
            p.x = a; p.z = b;
            col.resolve(p, r, true);
            if (Math.hypot(p.x - a, p.z - b) > 0.001) return false;
            this.resolve(p, r, feet, false);
            return Math.hypot(p.x - a, p.z - b) < 0.001;
          };
          if (free(x, z)) break;
          let found = false;
          for (let d = 0.1; !found && d <= 1.6; d += 0.1) for (let j = 0; j < 16; j++) {
            if (free(x + d * Math.cos(j * Math.PI / 8), z + d * Math.sin(j * Math.PI / 8))) { found = true; break; }
          }
          if (!found) { p.x = x; p.z = z; break; }
        }
      }
      // When the toes come down beside a seat, ease off its edge over several pictures.
      const distance = Math.hypot(p.x - x, p.z - z), limit = Math.hypot(dx, dz) + 0.1 / n;
      if (distance > limit) {
        p.x = x + (p.x - x) * limit / distance;
        p.z = z + (p.z - z) * limit / distance;
      }
      x = p.x; z = p.z;
    }
  }

  /** Can someone whose feet are `feet` m up go straight from (ax, az) to (bx, bz): no piece standing higher than
   *  their feet in the way (a bench's back between its seat and the lawn behind it)? */
  clear(ax: number, az: number, bx: number, bz: number, feet: number, r = 0.3) {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.1));
    for (let i = 0; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
      for (const b of this.near(x, z)) if (blocksAt(b, feet, feet + 0.02) && overlapsBody(b, x, z, r)) return false;
    }
    return true;
  }

  /** How high the thing under (x, z) stands that feet at `feet` m are on or over (0: the ground). */
  support(x: number, z: number, feet: number, air: boolean) {
    return this.supportPiece(x, z, feet, air)?.top ?? 0;
  }

  private static supports(b: Piece, x: number, z: number, reach: number) {
    return !b.wall && b.top > 0 && b.top <= reach
      && (b.heading === undefined ? within(b, x, z, 0.08) : orientedBoxDistance(oriented(b), x, z) === 0)
      && !b.lowCeilings?.some((ceiling) => within(ceiling, x, z, TOE));
  }

  supportPiece(x: number, z: number, feet: number, air: boolean) {
    const reach = feet + Ledges.rise(feet, air), nearby = this.near(x, z);
    let piece: Piece | undefined;
    for (const b of nearby) {
      if (b.top <= (piece?.top ?? 0) || !Ledges.supports(b, x, z, reach)) continue;
      if (nearby.some((ceiling) => ceiling.bottom !== undefined && blocksAt(ceiling, b.top, b.top + TOE)
        && overlapsBody(ceiling, x, z, 0.38))) continue;
      piece = b;
    }
    return piece;
  }

  private addSolidTops(col: Colliders, audit?: LedgeAudit, ceilings?: (b: AABB, top: number) => Box[]) {
    for (const b of col.boxes) {
      if (b.split || b.top === undefined || ledgeExclusion({ tag: b.tag })) continue;
      const { minX, maxX, minZ, maxZ, top, bottom, heading, tag } = b;
      const w = maxX - minX, d = maxZ - minZ;
      const wall = Math.min(w, d) < FOOT;
      const lowCeilings = wall ? undefined : ceilings?.(b, top);
      const piece = { minX, maxX, minZ, maxZ, top, ...(wall && { wall }),
        ...(bottom !== undefined && { bottom }), ...(heading !== undefined && { heading }),
        ...(lowCeilings?.length ? { lowCeilings } : {}) };
      if (wall) audit?.excluded(b, "top narrower than standing width");
      else audit?.surface(b, piece);
      this.add(piece);
      audit?.piece(b, piece);
      b.split = true;
      this.things.push({ x: (minX + maxX) / 2, z: (minZ + maxZ) / 2, w, d, tag,
        split: true, cap: top, low: wall ? Infinity : top, high: wall ? 0 : top,
        walls: Number(wall), cells: 1, decks: 0 });
    }
  }

  /** Build once per zone. Legacy footprints receive heights from the solid meshes beneath `root`. Once
   *  complete, split colliders delegate player collision to these pieces. `slice` schedules work between frames. */
  static build(root: THREE.Object3D, col: Colliders, opts: LedgeOptions = {}, slice?: (next: () => void) => void): Ledges {
    const led = new Ledges();
    const { audit } = opts;
    const grid = ledgeGrid(col, opts.sampleCell);
    if (!grid) { led.addSolidTops(col, audit); led.ready = true; return led; }
    const { circles, listed, x0, z0, nx, nz, cell: CELL } = grid;
    const boxes = grid.boxes.filter((b) => b.top === undefined);
    const solids = grid.boxes.filter((b) => b.top !== undefined);
    // Independently retain undersides over authored tops. An authored height describes only its own box.
    const ceilings = new Map<number, Set<number>>();
    const maxTop = opts.maxTop ?? Infinity;
    // the cells in a candidate's footprint (and one round it), and a coarse grid of where they are, to pass over the
    // town's other triangles quickly
    const mask = new Uint8Array(nx * nz), CO = 32, cnx = Math.ceil(nx / CO), coarse = new Uint8Array(cnx * Math.ceil(nz / CO));
    const tops = new Map<number, number>();
    /** The cells inside any candidate's own footprint. */
    const own = new Uint8Array(nx * nz);
    const mark = (ax: number, az: number, bx: number, bz: number) => {
      const g = Math.round(GROW / CELL) + 1;
      const i0 = Math.max(0, Math.floor((ax - x0) / CELL) - g), i1 = Math.min(nx - 1, Math.floor((bx - x0) / CELL) + g);
      const k0 = Math.max(0, Math.floor((az - z0) / CELL) - g), k1 = Math.min(nz - 1, Math.floor((bz - z0) / CELL) + g);
      for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
        mask[k * nx + i] = 1; coarse[Math.floor(k / CO) * cnx + Math.floor(i / CO)] = 1;
        if (i >= i0 + g && i <= i1 - g && k >= k0 + g && k <= k1 - g) own[k * nx + i] = 1;
      }
    };
    for (const b of solids) mark(b.minX, b.minZ, b.maxX, b.maxZ);
    const solidCells = own.slice();
    own.fill(0);
    if (solids.length) { mask.fill(0); coarse.fill(0); }
    for (const b of boxes) mark(b.minX, b.minZ, b.maxX, b.maxZ);
    for (const c of circles) mark(c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r);
    // (a listed roof's cells are read too, and nothing there is a candidate's own)
    const ownBefore = own.slice();
    for (const b of listed) mark(b.minX, b.minZ, b.maxX, b.maxZ);
    own.set(ownBefore);
    /** The cells under a listed roof. */
    const roofCell = new Uint8Array(nx * nz);
    for (const b of listed) for (let k = Math.max(0, Math.floor((b.minZ - z0) / CELL)); k <= Math.min(nz - 1, Math.floor((b.maxZ - z0) / CELL)); k++) for (let i = Math.max(0, Math.floor((b.minX - x0) / CELL)); i <= Math.min(nx - 1, Math.floor((b.maxX - x0) / CELL)); i++) {
      // (every cell the roof reaches into, by more than a finger)
      const cx0 = x0 + i * CELL, cz0 = z0 + k * CELL;
      if (cx0 + CELL > b.minX + 0.02 && cx0 < b.maxX - 0.02 && cz0 + CELL > b.minZ + 0.02 && cz0 < b.maxZ - 0.02) roofCell[k * nx + i] = 1;
    }

    /** Triangles that start above LOW: kept until the rest is read, then laid on what they sit on (12 numbers each: the
     *  lowest and the highest point, the corners, whether it is steep). */
    const upper: number[] = [], W = 12;
    /** The highest top in each cell that is level enough to stand on (`tops`: the highest of all), and the lowest thing
     *  over the cell (a thin one: `shade`). */
    // Track the corners covered by walkable triangles. An edge that merely grazes two grid cells
    // cannot turn a thin fence or a steep side into a platform.
    const footCorners = new Map<number, number>();
    const flats = new Map<number, number>(), roofs = new Map<number, number>(), shade = new Map<number, number>();
    /** A roof's own top over each cell, where it is level enough and low enough to stand on (a shelter's roof over its
     *  bench), and the lowest thing over that. */
    const decks = new Map<number, number>(), overDeck = new Map<number, number>();
    let thin = false;
    const T = { ax: 0, ay: 0, az: 0, bx: 0, by: 0, bz: 0, cx: 0, cy: 0, cz: 0, lo: 0, hi: 0, steep: false, i0: 0, i1: 0, k0: 0, k1: 0 };
    /** The cells the triangle in T may touch (false: none). */
    const span = () => {
      T.i0 = Math.max(0, Math.floor((Math.min(T.ax, T.bx, T.cx) - x0) / CELL - (1 - EDGE)) + 1); T.i1 = Math.min(nx - 1, Math.floor((Math.max(T.ax, T.bx, T.cx) - x0) / CELL - EDGE));
      T.k0 = Math.max(0, Math.floor((Math.min(T.az, T.bz, T.cz) - z0) / CELL - (1 - EDGE)) + 1); T.k1 = Math.min(nz - 1, Math.floor((Math.max(T.az, T.bz, T.cz) - z0) / CELL - EDGE));
      return T.i0 <= T.i1 && T.k0 <= T.k1;
    };
    /** Calls `f` for each cell of a candidate's footprint under T's bounds (until it returns true). */
    const cells = (f: (j: number, i: number, k: number) => boolean | void) => {
      for (let K = Math.floor(T.k0 / CO); K <= Math.floor(T.k1 / CO); K++) for (let I = Math.floor(T.i0 / CO); I <= Math.floor(T.i1 / CO); I++) {
        if (!coarse[K * cnx + I]) continue;
        for (let k = Math.max(T.k0, K * CO), ke = Math.min(T.k1, K * CO + CO - 1); k <= ke; k++) for (let i = Math.max(T.i0, I * CO), ie = Math.min(T.i1, I * CO + CO - 1); i <= ie; i++) {
          if (mask[k * nx + i] && f(k * nx + i, i, k)) return true;
        }
      }
      return false;
    };
    const over = (i: number, k: number) => {
      const cx0 = x0 + i * CELL, cz0 = z0 + k * CELL;
      return triOverlapsRect(T.ax, T.az, T.bx, T.bz, T.cx, T.cz, cx0 + EDGE * CELL, cz0 + EDGE * CELL, cx0 + (1 - EDGE) * CELL, cz0 + (1 - EDGE) * CELL);
    };
    /** T's top in a cell written down (a sloping top, a hood or a windshield, has its own height in each cell; a level
     *  one is the same all over). */
    const level = () => T.hi - T.lo < 0.03;
    const put = (j: number, i: number, k: number) => {
      const cur = tops.get(j) ?? 0, curF = flats.get(j) ?? 0;
      if (T.steep ? cur >= T.hi : curF > T.hi + 1e-5) return;
      let t = T.hi;
      if (level()) { if (!over(i, k)) return; }
      else {
        const cx0 = x0 + i * CELL, cz0 = z0 + k * CELL;
        t = triTopInRect(T.ax, T.ay, T.az, T.bx, T.by, T.bz, T.cx, T.cy, T.cz, cx0 + EDGE * CELL, cz0 + EDGE * CELL, cx0 + (1 - EDGE) * CELL, cz0 + (1 - EDGE) * CELL);
      }
      if (t <= FLOOR) return;
      if (t > cur) tops.set(j, t);
      if (!T.steep && t >= curF - 0.04) {
        if (t > curF) flats.set(j, t);
        let covered = t > curF + 0.04 ? 0 : footCorners.get(j) ?? 0;
        for (let corner = 0; corner < 4; corner++) {
          const bit = 1 << corner;
          if (covered & bit) continue;
          const x = x0 + (i + (corner & 1 ? 0.95 : 0.05)) * CELL;
          const z = z0 + (k + (corner & 2 ? 0.95 : 0.05)) * CELL;
          const eps = CELL * 0.002;
          if (triOverlapsRect(T.ax, T.az, T.bx, T.bz, T.cx, T.cz, x - eps, z - eps, x + eps, z + eps)) covered |= bit;
        }
        footCorners.set(j, covered);
      }
    };
    const tri = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
      const lo = Math.min(ay, by, cy), hi = Math.max(ay, by, cy);
      if (hi <= FLOOR) return;
      // which way it faces: not what faces down (the underside of a car's body or a table's top is no top to stand
      // on), and whether it is too steep to stand on (a pillar's flank, a sign's face)
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      const nxx = uy * vz - uz * vy, nyy = uz * vx - ux * vz, nzz = ux * vy - uy * vx;
      if (solids.length && (nyy < -1e-9 || thin) && hi - lo < 0.02) {
        for (let k = Math.max(0, Math.floor((Math.min(az, bz, cz) - z0) / CELL)); k <= Math.min(nz - 1, Math.floor((Math.max(az, bz, cz) - z0) / CELL)); k++) {
          for (let i = Math.max(0, Math.floor((Math.min(ax, bx, cx) - x0) / CELL)); i <= Math.min(nx - 1, Math.floor((Math.max(ax, bx, cx) - x0) / CELL)); i++) {
            const j = k * nx + i;
            if (!solidCells[j]) continue;
            const x = x0 + i * CELL, z = z0 + k * CELL;
            if (!triOverlapsRect(ax, az, bx, bz, cx, cz, x + CELL * EDGE, z + CELL * EDGE, x + CELL * (1 - EDGE), z + CELL * (1 - EDGE))) continue;
            let heights = ceilings.get(j);
            if (!heights) ceilings.set(j, heights = new Set());
            heights.add(lo);
          }
        }
      }
      if (nyy < -1e-9 && hi - lo < 0.02) return;
      // (a tall upright face lying exactly on a line between two cells would touch neither's middle, and a box with
      // round measures would have no sides: it is taken a hand's breadth into the cell beyond)
      if (hi >= LOW && nyy * nyy < 1e-12 * (nxx * nxx + nzz * nzz)) {
        const on = (v: number, o: number) => { const f = (v - o) / CELL; return Math.abs(f - Math.round(f)) < 1e-6; };
        if (Math.abs(ax - bx) < 1e-9 && Math.abs(ax - cx) < 1e-9 && on(ax, x0)) { ax += CELL * 0.25; bx = cx = ax; }
        else if (Math.abs(az - bz) < 1e-9 && Math.abs(az - cz) < 1e-9 && on(az, z0)) { az += CELL * 0.25; bz = cz = az; }
      }
      T.ax = ax; T.ay = ay; T.az = az; T.bx = bx; T.by = by; T.bz = bz; T.cx = cx; T.cy = cy; T.cz = cz; T.lo = lo; T.hi = hi;
      T.steep = nyy * nyy < STEEP * STEEP * (nxx * nxx + nyy * nyy + nzz * nzz);
      if (!span()) return;
      // (an awning, a thatch: only the room under it)
      if (thin) { cells((j, i, k) => { if ((shade.get(j) ?? Infinity) > lo && over(i, k)) shade.set(j, lo); }); return; }
      // starting above LOW it is over the thing, or sitting on it (a car's roof on its windows, a box on a crate):
      // settled once all is read
      if (lo >= LOW) { if (cells(() => true)) upper.push(lo, hi, ax, ay, az, bx, by, bz, cx, cy, cz, T.steep ? 1 : 0); }
      else cells(put);
    };
    /** The triangles kept back: one sits on a thing where the thing's top reaches it (within SIT), and, when it does
     *  somewhere, also where the thing is close under it (a car's roof over its body: the windows only meet it at
     *  their ends); round by round, as one may sit on another. What is left is over things: the room over them. */
    const layUpper = function* (): Generator<void, void> {
      const n = upper.length / W;
      let left = Array.from({ length: n }, (_, i) => i).sort((a, b) => upper[a * W] - upper[b * W]);
      /** Every triangle kept back (each is asked again, cell by cell, whether it is over the thing there). */
      const roofing = [...left];
      const load = (q: number) => {
        const o = q * W;
        T.lo = upper[o]; T.hi = upper[o + 1]; T.ax = upper[o + 2]; T.ay = upper[o + 3]; T.az = upper[o + 4]; T.bx = upper[o + 5]; T.by = upper[o + 6]; T.bz = upper[o + 7];
        T.cx = upper[o + 8]; T.cy = upper[o + 9]; T.cz = upper[o + 10]; T.steep = upper[o + 11] === 1;
        span();
      };
      for (let round = 0; round < 4 && left.length; round++) {
        const next: number[] = [];
        for (const [c, q] of left.entries()) {
          if (c % 200 === 199) yield;
          load(q);
          if (!cells((j) => (tops.get(j) ?? 0) >= T.lo - SIT)) { next.push(q); continue; }
          // on what it rests on, and on what is close under it (a car's roof over its body); over what is well under
          // it (a bench under a shelter's roof, a table under an awning) it is a roof, and over open ground nothing
          cells((j, i, k) => {
            const cur = tops.get(j) ?? 0;
            if (cur >= T.lo - SIT || (cur > 0 && T.lo - cur < GAP)) put(j, i, k);
            else if ((roofs.get(j) ?? Infinity) > T.lo && over(i, k)) roofs.set(j, T.lo);
          });
        }
        if (next.length === left.length) break;
        left = next;
      }
      for (const [c, q] of left.entries()) { if (c % 200 === 199) yield; load(q); cells((j, i, k) => { if ((roofs.get(j) ?? Infinity) > T.lo && over(i, k)) roofs.set(j, T.lo); }); }
      // Sample the highest walkable face of each roof and the clearance above it.
      const roofTri = function* (f: (j: number, i: number, k: number) => void): Generator<void, void> { for (const [c, q] of roofing.entries()) { if (c % 200 === 199) yield; load(q); cells((j, i, k) => { const r = roofs.get(j); if (r !== undefined && T.lo >= r - 1e-6 && (tops.get(j) ?? 0) < T.hi - 1e-6) f(j, i, k); }); } };
      yield* roofTri((j, i, k) => {
        if (T.steep) return;
        let t = T.hi;
        if (level()) { if (!over(i, k)) return; }
        else {
          const cx0 = x0 + i * CELL, cz0 = z0 + k * CELL;
          t = triTopInRect(T.ax, T.ay, T.az, T.bx, T.by, T.bz, T.cx, T.cy, T.cz, cx0 + EDGE * CELL, cz0 + EDGE * CELL, cx0 + (1 - EDGE) * CELL, cz0 + (1 - EDGE) * CELL);
        }
        if (t > (decks.get(j) ?? 0)) decks.set(j, t);
      });
      yield* roofTri((j, i, k) => { const d = decks.get(j); if (d !== undefined && T.lo > d + 0.3 && (overDeck.get(j) ?? Infinity) > T.lo && over(i, k)) overDeck.set(j, T.lo); });
    };

    // every solid mesh's triangles (not the instanced props: trees and palms are colliders of their own, left whole)
    const meshes: THREE.Mesh[] = [], thins = new Set<THREE.Mesh>();
    root.updateMatrixWorld(true);
    const walk = (o: THREE.Object3D, under = false) => {
      if (opts.skip?.(o)) return;
      under ||= !!opts.thin?.(o);
      const m = o as THREE.Mesh;
      if (m.isMesh && !(o as THREE.InstancedMesh).isInstancedMesh && !(o as THREE.SkinnedMesh).isSkinnedMesh && m.geometry?.attributes.position && visibleSolid(m.material)) { meshes.push(m); if (under) thins.add(m); }
      for (const c of o.children) walk(c, under);
    };
    walk(root);

    const finish = function* (): Generator<void, void> {
      yield* layUpper();
      // a cell's top; a wall (∞) where it is higher than a bench and there is no room to stand under what is over it
      // (an awning, a canopy), or where its top is only the flank of something that goes on up beside it, higher
      // than a car's roof (a fountain's column, a pillar's foot, a van's side: steep, more than a step above anything
      // level in the cell, and the cell next to it higher still)
      /** Cells under a thing's own top: what a roof covers and the thing's rim shuts in all round (a van's or a tall
       *  crate's inside, the middle of a column): there the roof's top is the thing's. A shelter's roof over its
       *  bench shuts nothing in (it is open in front): that stays a roof. */
      const filled = new Map<number, number>();
      const G = Math.round(GROW / CELL);
      const enclose = (ax: number, az: number, bx: number, bz: number) => {
        const i0 = Math.max(0, Math.floor((ax - x0) / CELL) - G), i1 = Math.min(nx - 1, Math.ceil((bx - x0) / CELL) - 1 + G);
        const k0 = Math.max(0, Math.floor((az - z0) / CELL) - G), k1 = Math.min(nz - 1, Math.ceil((bz - z0) / CELL) - 1 + G);
        const w = i1 - i0 + 1, h = k1 - k0 + 1;
        let rmin = Infinity;
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) { const r = roofs.get(k * nx + i); if (r !== undefined && r < rmin) rmin = r; }
        if (rmin === Infinity) return;
        // the rim: what reaches up to that roof; everything else is flooded from the window's border
        const rim = (q: number) => (tops.get((k0 + Math.floor(q / w)) * nx + i0 + (q % w)) ?? 0) >= rmin - SIT;
        const seen = new Uint8Array(w * h), stack: number[] = [];
        for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) if ((i === 0 || k === 0 || i === w - 1 || k === h - 1) && !rim(k * w + i)) { seen[k * w + i] = 1; stack.push(k * w + i); }
        while (stack.length) {
          const q = stack.pop()!, qi = q % w, qk = (q - qi) / w;
          for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const ni = qi + di, nk = qk + dk;
            if (ni < 0 || nk < 0 || ni >= w || nk >= h) continue;
            const n = nk * w + ni;
            if (!seen[n] && !rim(n)) { seen[n] = 1; stack.push(n); }
          }
        }
        for (let q = 0; q < w * h; q++) {
          if (seen[q] || rim(q)) continue;
          const j = (k0 + Math.floor(q / w)) * nx + i0 + (q % w);
          if (roofs.get(j) !== undefined) filled.set(j, decks.get(j) ?? Infinity);
        }
      };
      for (const [n, b] of boxes.entries()) { if (n % 16 === 0) yield; enclose(b.minX, b.minZ, b.maxX, b.maxZ); }
      for (const [n, c] of circles.entries()) { if (n % 32 === 0) yield; enclose(c.x - c.r, c.z - c.r, c.x + c.r, c.z + c.r); }
      /** The cells that are the flank of something higher beside them, and how high that is. */
      const flank = new Map<number, number>();
      const cellTop = (i: number, k: number) => {
        if (i < 0 || k < 0 || i >= nx || k >= nz) return 0;
        const j = k * nx + i, own = filled.get(j);
        // (a thing's own top over its shut-in middle: with room over it, a top like any other)
        if (own !== undefined) return Math.min(overDeck.get(j) ?? Infinity, shade.get(j) ?? Infinity) - own < HEAD ? Infinity : own;
        const t = tops.get(j) ?? 0;
        if (t <= 0) return 0;
        if (Math.min(roofs.get(j) ?? Infinity, shade.get(j) ?? Infinity) - t < HEAD) return Infinity;
        if (t - (flats.get(j) ?? 0) > STEP) {
          let up = 0;
          for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
            const a = i + di, b = k + dk;
            if (a >= 0 && b >= 0 && a < nx && b < nz) up = Math.max(up, tops.get(b * nx + a) ?? 0);
          }
          // The side blocks only up to the adjoining higher surface.
          if (up > t + STEP) { flank.set(j, up); return Infinity; }
        }
        return t;
      };
      /** The top of a registered deck with room to stand, independent of any solid props below it. */
      const deckTop = (i: number, k: number) => {
        if (i < 0 || k < 0 || i >= nx || k >= nz || !roofCell[k * nx + i]) return 0;
        const j = k * nx + i;
        // (where the roof lies on its own wall or post, that top is the roof's)
        const own = tops.get(j) ?? 0, d = filled.has(j) ? undefined : decks.get(j) ?? (own >= LOW && roofs.get(j) === undefined ? own : undefined);
        if (d === undefined || d > maxTop || (overDeck.get(j) ?? Infinity) - d < HEAD || (shade.get(j) ?? Infinity) - d < HEAD) return 0;
        return d;
      };
      const split = (source: LedgeSource, inside: (x: number, z: number) => boolean, ax: number, az: number, bx: number, bz: number, cap: number, note: Thing, ledge = false): boolean => {
        // the collider's cells and a ring of GROW m round it: a bench's seat is often wider than its collider
        const i0 = Math.max(0, Math.floor((ax - x0) / CELL) - G), i1 = Math.min(nx - 1, Math.ceil((bx - x0) / CELL) - 1 + G);
        const k0 = Math.max(0, Math.floor((az - z0) / CELL) - G), k1 = Math.min(nz - 1, Math.ceil((bz - z0) / CELL) - 1 + G);
        const w = i1 - i0 + 1, h = k1 - k0 + 1;
        // 0 nothing, 1 a low top, 2 a wall, 3 open ground inside the collider; `tops` as read
        const kind = new Uint8Array(w * h), top = new Float32Array(w * h), stack: number[] = [];
        let known = 0, low = 0, floor = Infinity, past = 0;
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
          const x = x0 + (i + 0.5) * CELL, z = z0 + (k + 0.5) * CELL;
          if (!inside(x, z)) continue;
          const t = cellTop(i, k), q = (k - k0) * w + (i - i0);
          if (t > 0) { kind[q] = Number.isFinite(t) && t <= cap ? 1 : 2; top[q] = t; stack.push(q); known++; if (Number.isFinite(t) && t <= cap) { low++; floor = Math.min(floor, t); } else note.walls++; }
          else {
            // nothing built here: open ground beside what is (a collider's margin round a bench), a wall away from it
            let beside = false;
            for (let dk = -1; dk <= 1 && !beside; dk++) for (let di = -1; di <= 1; di++) if (cellTop(i + di, k + dk) > 0) { beside = true; break; }
            kind[q] = beside ? 3 : 2; top[q] = Infinity;
          }
        }
        // (under a roof one can stand on, a collider with nothing low in it is split all the same, into walls as high
        // as the room under that roof: to whoever stands on the roof it is no wall)
        let roofed = 0, insideN = 0;
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) if (inside(x0 + (i + 0.5) * CELL, z0 + (k + 0.5) * CELL)) { insideN++; if (deckTop(i, k) > 0) roofed++; }
        const covered = insideN > 0 && roofed >= insideN * 0.5;
        if (!low && !covered) {
          audit?.excluded(source, "no uncovered solid top within the sampled height range");
          return false;
        }
        // what is built in the collider, followed out into the ring (the rest of the seat, the back behind it)
        while (stack.length) {
          const q = stack.pop()!, qi = q % w, qk = (q - qi) / w;
          for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) {
            const ni = qi + di, nk = qk + dk;
            if (ni < 0 || nk < 0 || ni >= w || nk >= h || kind[nk * w + ni]) continue;
            const t = cellTop(i0 + ni, k0 + nk);
            if (t <= 0) continue;
            const n = nk * w + ni;
            kind[n] = Number.isFinite(t) && t <= cap ? 1 : 2; top[n] = t; known++;
            if (Number.isFinite(t) && t <= cap) {
              low++;
              // a low top that runs on past the ring is a floor passing under the collider (a pier's deck under its
              // edge, a terrace under its rail), not a thing to jump onto: the collider stays the wall it was
              // (a metre of it or more: a hydrant by a bench is not a floor; and as low as what is lowest in the
              // collider itself: a boardwalk that starts beside the end of a low wall passes under nothing)
              // (unless the town says it is one: a deck's edge that is a ledge, tagged so)
              if (!ledge && t <= floor + 0.05 && (ni === 0 || nk === 0 || ni === w - 1 || nk === h - 1) && !own[(k0 + nk) * nx + i0 + ni] && ++past * CELL >= 1) {
                audit?.excluded(source, "neighboring terrain or deck continues through the footprint");
                return false;
              }
            }
            stack.push(n);
          }
        }
        // A connected footprint needs width and depth for both feet. Small pieces still block below their top.
        const footing = new Uint8Array(w * h);
        const span = Math.ceil(FOOT / CELL);
        for (let k = 0; k + span <= h; k++) for (let i = 0; i + span <= w; i++) {
          let min = Infinity, max = 0;
          for (let dz = 0; dz < span; dz++) for (let dx = 0; dx < span; dx++) {
            const q = (k + dz) * w + i + dx;
            const t = kind[q] === 1 ? top[q] : 0;
            min = Math.min(min, t); max = Math.max(max, t);
          }
          if (min <= 0 || max - min > 0.18) continue;
          const last = span - 1;
          const hasCorner = (dx: number, dz: number, bit: number) => {
            const j = (k0 + k + dz) * nx + i0 + i + dx;
            return filled.has(j) || ((footCorners.get(j) ?? 0) & bit) !== 0;
          };
          if (CELL <= FOOT && (!hasCorner(0, 0, 1) || !hasCorner(last, 0, 2)
            || !hasCorner(0, last, 4) || !hasCorner(last, last, 8))) continue;
          for (let dz = 0; dz < span; dz++) for (let dx = 0; dx < span; dx++) footing[(k + dz) * w + i + dx] = 1;
        }
        note.cells = known;
        note.low = Infinity; note.high = 0;
        for (let q = 0; q < top.length; q++) if (footing[q]) {
          note.low = Math.min(note.low, top[q]); note.high = Math.max(note.high, top[q]);
        }
        if (!Number.isFinite(note.low) && !covered) {
          audit?.excluded(source, "no connected level patch wide enough for both feet");
          return false;
        }
        if (audit) {
          if (!Number.isFinite(note.low)) audit.excluded(source, "covered footprint has a separately listed roof");
          for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) {
            if (!footing[k * w + i]) continue;
            const minX = x0 + (i0 + i) * CELL, minZ = z0 + (k0 + k) * CELL;
            audit.surface(source, { minX, maxX: minX + CELL, minZ, maxZ: minZ + CELL, top: top[k * w + i] });
          }
        }
        // rows of cells of a kind (a top to stand on, a wall, a roof to stand on) joined into pieces, the same rows
        // joined down the collider. A wall under a roof one can stand on is only as high as the room under that roof
        // (to whoever stands on the roof it is no wall); elsewhere a wall has no top.
        const deckOf = new Float32Array(w * h);
        for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) {
          const d = deckTop(i0 + i, k0 + k), q = k * w + i;
          // (not a roof right over a top one stands on: there is no room between)
          if (d > 0 && !(kind[q] === 1 && d - top[q] < HEAD)) deckOf[q] = d;
        }
        const rows = (value: (q: number) => number, extra: Partial<Piece>) => {
          let open: Run[] = [];
          for (let k = 0; k <= h; k++) {
            const runs: Run[] = [];
            if (k < h) for (let i = 0; i < w; i++) {
              const t = value(k * w + i);
              if (!(t > 0)) continue;
              const last = runs[runs.length - 1];
              if (last && last.i1 === i - 1 && joins(last, t, t)) { last.i1 = i; last.maxX = x0 + (i0 + i + 1) * CELL; last.top = Math.max(last.top, t); last.low = Math.min(last.low, t); }
              else runs.push({ i0: i, i1: i, low: t, minX: x0 + (i0 + i) * CELL, maxX: x0 + (i0 + i + 1) * CELL, minZ: z0 + (k0 + k) * CELL, maxZ: z0 + (k0 + k + 1) * CELL, top: t });
            }
            const next: Run[] = [];
            for (const o of open) {
              const r = runs.find((q) => q.i0 === o.i0 && q.i1 === o.i1 && joins(o, q.low, q.top));
              if (r) { o.maxZ = r.maxZ; o.top = Math.max(o.top, r.top); o.low = Math.min(o.low, r.low); runs.splice(runs.indexOf(r), 1); next.push(o); }
              else {
                const piece = { minX: o.minX, maxX: o.maxX, minZ: o.minZ, maxZ: o.maxZ, top: o.top, ...extra };
                led.add(piece);
                audit?.piece(source, piece);
              }
            }
            open = [...next, ...runs];
          }
        };
        rows((q) => footing[q] ? top[q] : 0, {});
        const wallTop = (q: number) => {
          const f = flank.get((k0 + Math.floor(q / w)) * nx + i0 + (q % w)), d = deckOf[q];
          if (f !== undefined) return d > 0 ? Math.min(f, d - 0.02) : f;
          return d > 0 ? Math.max(0.3, d - 0.25) : Infinity;
        };
        rows((q) => kind[q] === 2 ? wallTop(q) : kind[q] === 1 && !footing[q] ? top[q] : 0, { wall: true });
        for (let q = 0; q < w * h; q++) if (deckOf[q] > 0) note.decks++;
        return true;
      };
      // For thin rails the grid can miss the slats or resolve gaps as full-height walls. Use a single
      // conservative barrier at the highest sampled point if the samples cover the length of the rail.
      // Compact posts use the same rule. Builders can supply a height for sparse or instanced geometry.
      const clearance = (inside: (x: number, z: number) => boolean, b: Box, cap: number, hint?: number) => {
        const w = b.maxX - b.minX, d = b.maxZ - b.minZ;
        const i0 = Math.floor((b.minX - x0) / CELL), i1 = Math.floor((b.maxX - x0) / CELL);
        const k0 = Math.floor((b.minZ - z0) / CELL), k1 = Math.floor((b.maxZ - z0) / CELL);
        const limit = cap;
        // Authored heights describe the prop alone. Nearby façades and posts have their own colliders.
        if (hint !== undefined) return hint > STEP && hint <= limit ? hint : 0;
        let high = 0;
        const spans = new Set<number>();
        for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
          const x = x0 + (i + 0.5) * CELL, z = z0 + (k + 0.5) * CELL;
          if (!inside(x, z)) continue;
            const t = cellTop(i, k);
          if (!Number.isFinite(t) || t > limit) return 0;
          high = Math.max(high, t);
          if (t > STEP) spans.add(w >= d ? i : k);
        }
        return spans.size * CELL >= Math.max(w, d) / 4 ? high : 0;
      };
      const addVault = (b: Box, top: number) => led.add({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, top, wall: true });
      const thing = (x: number, z: number, w: number, d: number, cap: number, tag?: string): Thing => {
        const t = { x, z, w, d, tag, split: false, cap, low: Infinity, high: 0, walls: 0, cells: 0, decks: 0 };
        led.things.push(t);
        return t;
      };
      for (const [n, b] of boxes.entries()) {
        if (n % 8 === 0) yield;
        const inside = (x: number, z: number) => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ;
        const note = thing((b.minX + b.maxX) / 2, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, b.maxZ - b.minZ, maxTop, b.tag);
        const narrow = Math.min(note.w, note.d) < FOOT;
        if (b.vault !== undefined) audit?.excluded(b, "sparse rail or prop has clearance only");
        if (b.vault === undefined && split(b, inside, b.minX, b.minZ, b.maxX, b.maxZ, maxTop, note, b.tag === "ledge")) {
          b.split = note.split = true;
          continue;
        }
        const top = narrow || b.vault !== undefined ? clearance(inside, b, maxTop, b.vault) : 0;
        if (top) { addVault(b, top); note.vault = top; b.split = note.split = true; }
      }
      for (const [n, c] of circles.entries()) {
        if (n % 16 === 0) yield;
        const inside = (x: number, z: number) => (x - c.x) ** 2 + (z - c.z) ** 2 <= c.r * c.r;
        const note = thing(c.x, c.z, c.r * 2, c.r * 2, maxTop, c.tag);
        const b = { minX: c.x - c.r, maxX: c.x + c.r, minZ: c.z - c.r, maxZ: c.z + c.r };
        if (c.vault !== undefined) audit?.excluded(c, "sparse prop has clearance only");
        else if (c.r * 2 < FOOT + CELL * 0.5) audit?.excluded(c, "diameter too small for stable footing");
        if (c.vault === undefined && c.r * 2 >= FOOT + CELL * 0.5 && split(c, inside, b.minX, b.minZ, b.maxX, b.maxZ, maxTop, note)) {
          c.split = note.split = true;
          continue;
        }
        const top = clearance(inside, b, maxTop, c.vault);
        if (!top) continue;
        const mid = c.r / 2, side = Math.sqrt(c.r * c.r - mid * mid);
        addVault({ ...b, minZ: c.z - mid, maxZ: c.z + mid }, top);
        addVault({ minX: c.x - side, maxX: c.x + side, minZ: b.minZ, maxZ: c.z - mid }, top);
        addVault({ minX: c.x - side, maxX: c.x + side, minZ: c.z + mid, maxZ: b.maxZ }, top);
        note.vault = top;
        c.split = note.split = true;
      }
      // the listed roofs themselves: their tops, in rows of cells of a height joined down the roof
      for (const b of listed) {
        yield;
        audit?.excluded(b, "no roof surface with standing clearance in the sampled height range");
        const i0 = Math.max(0, Math.floor((b.minX - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((b.maxX - x0) / CELL));
        const k0 = Math.max(0, Math.floor((b.minZ - z0) / CELL)), k1 = Math.min(nz - 1, Math.floor((b.maxZ - z0) / CELL));
        let open: Run[] = [];
        for (let k = k0; k <= k1 + 1; k++) {
          const runs: Run[] = [];
          if (k <= k1) for (let i = i0; i <= i1; i++) {
            const t = deckTop(i, k);
            if (!(t > 0)) continue;
            if (audit) audit.surface(b, { minX: x0 + i * CELL, maxX: x0 + (i + 1) * CELL,
              minZ: z0 + k * CELL, maxZ: z0 + (k + 1) * CELL, top: t, deck: true });
            const last = runs[runs.length - 1];
            if (last && last.i1 === i - 1 && joins(last, t, t)) { last.i1 = i; last.maxX = x0 + (i + 1) * CELL; last.top = Math.max(last.top, t); last.low = Math.min(last.low, t); }
            else runs.push({ i0: i, i1: i, low: t, minX: x0 + i * CELL, maxX: x0 + (i + 1) * CELL, minZ: z0 + k * CELL, maxZ: z0 + (k + 1) * CELL, top: t });
          }
          const next: Run[] = [];
          for (const o of open) {
            const r = runs.find((q) => q.i0 === o.i0 && q.i1 === o.i1 && joins(o, q.low, q.top));
            if (r) { o.maxZ = r.maxZ; o.top = Math.max(o.top, r.top); o.low = Math.min(o.low, r.low); runs.splice(runs.indexOf(r), 1); next.push(o); }
            else {
              const piece = { minX: o.minX, maxX: o.maxX, minZ: o.minZ, maxZ: o.maxZ, top: o.top, deck: true };
              led.add(piece);
              audit?.piece(b, piece);
            }
          }
          open = [...next, ...runs];
        }
      }
      yield;
      led.addSolidTops(col, audit, (b, top) => {
        const blocked: Box[] = [];
        for (let k = Math.floor((b.minZ - z0) / CELL); k <= Math.floor((b.maxZ - z0) / CELL); k++) {
          for (let i = Math.floor((b.minX - x0) / CELL); i <= Math.floor((b.maxX - x0) / CELL); i++) {
            const heights = ceilings.get(k * nx + i);
            const minX = x0 + i * CELL, minZ = z0 + k * CELL;
            if (heights && [...heights].some((y) => y > top + TOE && y < top + HEAD - TOE
              && !solids.some((solid) => solid.bottom !== undefined && Math.abs(solid.bottom - y) <= TOE
                && solid.minX < minX + CELL && solid.maxX > minX && solid.minZ < minZ + CELL && solid.maxZ > minZ))) {
              blocked.push({ minX, maxX: minX + CELL, minZ, maxZ: minZ + CELL });
            }
          }
        }
        return blocked;
      });
      led.ready = true;
    };

    const v = new THREE.Vector3();
    let mi = 0, ti = 0, decoration = 0;
    const work = () => {
      const t0 = performance.now();
      while (mi < meshes.length) {
        const m = meshes[mi], pos = m.geometry.attributes.position as THREE.BufferAttribute, idx = m.geometry.index;
        const decorations = m.geometry.userData.ledgeDecoration as [number, number][] | undefined;
        thin = thins.has(m);
        const n = idx ? idx.count : pos.count, a = pos.array as Float32Array, flat = !idx && pos.itemSize === 3 && !(pos as unknown as { isInterleavedBufferAttribute?: boolean }).isInterleavedBufferAttribute && isIdentity(m.matrixWorld);
        const p = [0, 0, 0, 0, 0, 0, 0, 0, 0];
        for (; ti + 2 < n; ti += 3) {
          // Scenery details share a draw with their host prop without providing footing.
          if (decorations?.[decoration]?.[0] === ti) {
            ti = decorations[decoration++][1] - 3;
            continue;
          }
          if (flat) { const o = ti * 3; tri(a[o], a[o + 1], a[o + 2], a[o + 3], a[o + 4], a[o + 5], a[o + 6], a[o + 7], a[o + 8]); }
          else {
            for (let k = 0; k < 3; k++) { v.fromBufferAttribute(pos, idx ? idx.getX(ti + k) : ti + k).applyMatrix4(m.matrixWorld); p[k * 3] = v.x; p[k * 3 + 1] = v.y; p[k * 3 + 2] = v.z; }
            tri(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8]);
          }
          if (slice && (ti & 2047) === 0 && performance.now() - t0 > 5) { ti += 3; slice(work); return; }
        }
        mi++; ti = 0; decoration = 0;
      }
      const last = finish(), on = () => {
        const t0 = performance.now();
        while (!last.next().done) if (slice && opts.steps && performance.now() - t0 > 5) { slice(on); return; }
      };
      on();
    };
    if (slice) slice(work); else work();
    return led;
  }

  /** The heights have been read (false while a sliced build is still at work). */
  ready = false;
}

const NONE: Piece[] = [];

const _a = new Float64Array(30), _b = new Float64Array(30);
/** The highest point of a triangle over a rectangle of the ground plan (−Infinity: none of it is over it). The
 *  triangle is cut down to the rectangle, side by side; what is left has its highest point at a corner. */
export function triTopInRect(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, x0: number, z0: number, x1: number, z1: number) {
  let src = _a, dst = _b, n = 3;
  src[0] = ax; src[1] = ay; src[2] = az; src[3] = bx; src[4] = by; src[5] = bz; src[6] = cx; src[7] = cy; src[8] = cz;
  for (let side = 0; side < 4 && n > 0; side++) {
    // (which coordinate, on which side of which line)
    const c = side < 2 ? 0 : 2, lim = side === 0 ? x0 : side === 1 ? x1 : side === 2 ? z0 : z1, keepAbove = side % 2 === 0;
    let m = 0;
    for (let i = 0; i < n; i++) {
      const p = i * 3, q = ((i + 1) % n) * 3;
      const dp = keepAbove ? src[p + c] - lim : lim - src[p + c], dq = keepAbove ? src[q + c] - lim : lim - src[q + c];
      if (dp >= 0) { dst[m * 3] = src[p]; dst[m * 3 + 1] = src[p + 1]; dst[m * 3 + 2] = src[p + 2]; m++; }
      if ((dp >= 0) !== (dq >= 0)) {
        const t = dp / (dp - dq);
        dst[m * 3] = src[p] + (src[q] - src[p]) * t; dst[m * 3 + 1] = src[p + 1] + (src[q + 1] - src[p + 1]) * t; dst[m * 3 + 2] = src[p + 2] + (src[q + 2] - src[p + 2]) * t; m++;
      }
    }
    n = m;
    const sw = src; src = dst; dst = sw;
  }
  let top = -Infinity;
  for (let i = 0; i < n; i++) top = Math.max(top, src[i * 3 + 1]);
  return top;
}

function visibleSolid(m: THREE.Material | THREE.Material[]) {
  const ms = Array.isArray(m) ? m : [m];
  return ms.some((x) => x && x.visible !== false && !(x.transparent && x.opacity < 0.6));
}

function isIdentity(m: THREE.Matrix4) {
  const e = m.elements;
  return e[0] === 1 && e[5] === 1 && e[10] === 1 && e[15] === 1 && e[1] === 0 && e[2] === 0 && e[3] === 0 && e[4] === 0 && e[6] === 0 && e[7] === 0 && e[8] === 0 && e[9] === 0 && e[11] === 0 && e[12] === 0 && e[13] === 0 && e[14] === 0;
}
