import * as THREE from "three";
import { ROAD_EDITION, type RoadEdge } from "../../content/road";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CREST_HEIGHT, EXIT_ASPHALT, EXIT_MEADOW, EXIT_PREVIEW_LENGTH, EXIT_SHARED_LENGTH, EXIT_VERGE, LANE, makeExitGeometry, ROAD_HALF, SECONDARY_SHOULDER, roadCenter, roadHeight } from "../world/roadExit";
import { colourMerge, rand } from "../world/util";
import { ROAD_LOOK } from "./look";
import { roadSceneryRows, type RoadTier } from "./tier";

export const PIECE_LENGTH = EXIT_SHARED_LENGTH;
export { LANE, ROAD_HALF };
const STEPS = 16;

export const center = roadCenter;
export const height = roadHeight;
export const course = (s: number) => Math.PI - Math.atan((center(s + 0.5) - center(s - 0.5)));
export const laneOffset = (lane: number) => (lane - 1) * LANE;
export const laneAt = (x: number) => THREE.MathUtils.clamp(Math.round(x / LANE) + 1, 0, 2);

type Kind = "cone" | "boost" | "ramp";
export type Feature = { kind: Kind; s: number; x: number; hit: boolean; phase: number };
type Scenery = { kind: "cactus" | "rock" | "pole" | "sign"; s: number; x: number; seed: number };
type ObstacleKind = "cactus" | "pole" | "wire";
export type TrackPiece = {
  index: number; mesh: THREE.Mesh<THREE.BufferGeometry>; features: Feature[]; vergeVertices: number; terrainStart: number;
  obstacles: { kind: ObstacleKind; start: number; end: number }[];
};
type PieceGeometry = Omit<TrackPiece, "index" | "mesh"> & { geometry: THREE.BufferGeometry };
export type RoadOpening = readonly PieceGeometry[];
type Part = [THREE.BufferGeometry, THREE.ColorRepresentation];

/** The desert floor: flat by the road, rolling into low dunes farther out. */
export function dune(s: number, x: number) {
  const out = Math.abs(x);
  if (out <= 9) return 0;
  const rise = THREE.MathUtils.smoothstep(out, 9, 36) * THREE.MathUtils.smoothstep(s, 0, 16);
  return rise * (1.5 * Math.sin(s / 41 + x / 29) + 1.0 * Math.sin(s / 19 - x / 37 + 1.3) + 0.55 * Math.sin(x / 11 + s / 67));
}
/** A point on the ground beside the road, `x` metres from its middle. */
export const ground = (s: number, x: number, y = 0) => new THREE.Vector3(center(s) + x, height(s) + dune(s, x) + y, -s);

const ACROSS = [ROAD_HALF, 8.3, 12, 20, 34, 56, 92, 160, 320];
const OPENING_SHOULDER = 18;
const PREVIEW_ACROSS = [ROAD_HALF, 8.3, OPENING_SHOULDER, 20, 28, EXIT_VERGE, 40, EXIT_MEADOW.blend, EXIT_MEADOW.edge];
const OPENING_ACROSS = [...PREVIEW_ACROSS, ...ACROSS.filter((x) => x > EXIT_MEADOW.edge)];
const SAND = ROAD_LOOK.sand.map((c) => new THREE.Color(c));
const SHOULDER = new THREE.Color(ROAD_LOOK.shoulder).lerp(new THREE.Color("#efd1a3"), 0.48);
const { lerp, smoothstep } = THREE.MathUtils;

function sandTone(s: number, x: number, shoulder: boolean, tone: THREE.Color) {
  if (shoulder) return tone.copy(SHOULDER);
  const n = Math.sin(s * 0.171 + x * 0.093) * Math.sin(s * 0.047 - x * 0.131 + 2.1);
  return tone.copy(SAND[0]).lerp(n > 0 ? SAND[2] : SAND[1], Math.min(1, Math.abs(n) * 1.7));
}

/** Both sides of the desert floor for one piece: flat-shaded facets in three tones of sand. */
function terrain(s0: number, length = PIECE_LENGTH, meadow?: THREE.Color, townPreview = false, nearOnly = false) {
  const across = nearOnly ? ACROSS.filter((x) => x <= SECONDARY_SHOULDER) : !meadow ? ACROSS : !townPreview ? OPENING_ACROSS
    : s0 >= EXIT_PREVIEW_LENGTH ? [0, ...PREVIEW_ACROSS] : PREVIEW_ACROSS;
  const positions: number[] = [], colours: number[] = [];
  const tone = new THREE.Color(), colour = new THREE.Color();
  for (const side of [-1, 1]) for (let i = 0; i < STEPS; i++) for (let j = 0; j + 1 < across.length; j++) {
    const a = s0 + i * length / STEPS, b = s0 + (i + 1) * length / STEPS, lo = side * across[j], hi = side * across[j + 1];
    // Alternate the diagonal so the facets do not line up in rows.
    const quads = (i + j) % 2 ? [[a, lo], [b, lo], [b, hi], [a, lo], [b, hi], [a, hi]] : [[a, lo], [b, lo], [a, hi], [b, lo], [b, hi], [a, hi]];
    for (let k = 0; k < 2; k++) {
      const tri = quads.slice(k * 3, k * 3 + 3);
      const ms = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, mx = (tri[0][1] + tri[1][1] + tri[2][1]) / 3;
      sandTone(ms, mx, across[j] === ROAD_HALF, tone);
      for (const [s, x] of side < 0 ? tri : [tri[0], tri[2], tri[1]]) {
        const p = ground(s, x, -0.07);
        colour.copy(tone);
        if (meadow) {
          // The asphalt and near shoulders follow the road. The outside edge meets the straight meadow cutout.
          const opening = townPreview ? 1 : 1 - smoothstep(s, 128, EXIT_PREVIEW_LENGTH);
          p.x -= center(s) * opening * smoothstep(Math.abs(x), 20, EXIT_MEADOW.blend);
          const verge = side > 0 ? EXIT_MEADOW.coastVerge : EXIT_VERGE;
          const blend = side > 0 ? EXIT_MEADOW.coastBlend : EXIT_MEADOW.blend;
          // The parallel Harbor Road and Oak Avenue previews take over the outer slopes.
          const shoulder = townPreview
            ? 1 - (side > 0 ? smoothstep(x, OPENING_SHOULDER, 20) : smoothstep(-x, 28, EXIT_VERGE))
            : 1 - smoothstep(Math.abs(p.x), verge, blend);
          const corridor = townPreview ? smoothstep(s, -EXIT_MEADOW.apron, 0) * (1 - smoothstep(s, EXIT_PREVIEW_LENGTH, EXIT_MEADOW.blendEnd)) : 1;
          const grass = opening * (1 - corridor * shoulder);
          const meadowY = EXIT_MEADOW.y - CREST_HEIGHT;
          // Overlap the meadow's cut edges and sink the apron and the back edge into its surface.
          const overlap = smoothstep(s, -EXIT_MEADOW.apron, 0) * (1 - smoothstep(s, EXIT_MEADOW.cutEnd, EXIT_PREVIEW_LENGTH + PIECE_LENGTH))
            * (1 - smoothstep(Math.abs(p.x), EXIT_MEADOW.cut, EXIT_MEADOW.edge));
          p.y = lerp(p.y, meadowY - 0.02 + 0.04 * overlap, grass);
          colour.lerp(meadow, grass);
          // The last row meets the coarser dunes of the next streamed piece.
          if (!townPreview && s === EXIT_PREVIEW_LENGTH) {
            const j = ACROSS.findIndex((width) => width >= Math.abs(x));
            if (j > 0) {
              const lo = ACROSS[j - 1], hi = ACROSS[j];
              p.y = height(s) - 0.07 + lerp(dune(s, side * lo), dune(s, side * hi), (Math.abs(x) - lo) / (hi - lo));
            }
          }
        }
        positions.push(p.x, p.y, p.z);
        colours.push(colour.r, colour.g, colour.b);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  g.computeVertexNormals();
  return g;
}

/** The poles stand every POLE_GAP metres on the right, with one wire sagging between each pair. */
export const POLE_GAP = PIECE_LENGTH / 2;
export const POLE_X = 12.5;
const POLE_FIRST = 10;
const OPENING_SIGHTLINE = 96;
// Keep the first poles and their wires in the gap before Harbor Road in both views.
const sightlineOffset = (s: number, x: number, margin: number) => {
  const offset = Math.sign(x) * Math.max(Math.abs(x), margin - Math.sign(x) * center(s));
  if (s >= EXIT_PREVIEW_LENGTH) return offset;
  return THREE.MathUtils.clamp(offset, -28, OPENING_SHOULDER);
};
const poleOffset = (s: number) => s < EXIT_PREVIEW_LENGTH ? OPENING_SHOULDER : sightlineOffset(s, POLE_X, 23);
export const firstPole = () => ground(POLE_FIRST, poleOffset(POLE_FIRST), 6.33);
function wire(s0: number, gap = POLE_GAP, x0 = poleOffset(s0), x1 = poleOffset(s0 + gap)) {
  const positions: number[] = [], index: number[] = [];
  const spans = 6;
  const start = ground(s0, x0), end = ground(s0 + gap, x1);
  for (const arm of [-0.82, 0.82]) {
    const base = positions.length / 3;
    for (let i = 0; i <= spans; i++) {
      const t = i / spans, sag = 4 * t * (1 - t) * 0.85;
      const x = THREE.MathUtils.lerp(start.x, end.x, t) + arm, z = THREE.MathUtils.lerp(start.z, end.z, t);
      // The pole's crossarm lies across the road; the wire hangs from its two insulators.
      const y = THREE.MathUtils.lerp(start.y, end.y, t) - 0.07 + 6.12 - sag;
      positions.push(x, y + 0.012, z, x, y - 0.012, z);
      if (i) { const a = base + i * 2 - 2; index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a + 2, a + 1, a, a + 2, a + 3, a + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function point(s: number, x = 0, y = 0, out = new THREE.Vector3()) {
  return out.set(center(s) + x, height(s) + y, -s);
}

export function ribbon(s0: number, length: number, lo: number, hi: number, y: number, steps: number) {
  const positions: number[] = [];
  const triangles: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const s = s0 + i * length / steps, x = center(s), h = height(s) + y;
    positions.push(x + lo, h, -s, x + hi, h, -s);
    if (i) { const a = i * 2 - 2; triangles.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
}

export const RAMP_LENGTH = 5;
export const RAMP_RISE = 0.65;

function rampTop(s: number, x: number, y: number) {
  return point(s, x, y + 0.035);
}

function wedge(s: number, x: number) {
  const front = s - RAMP_LENGTH / 2, back = s + RAMP_LENGTH / 2;
  const positions = [
    rampTop(front, x - 1.45, 0), rampTop(front, x + 1.45, 0), rampTop(back, x - 1.45, 0),
    rampTop(back, x + 1.45, 0), rampTop(back, x - 1.45, RAMP_RISE), rampTop(back, x + 1.45, RAMP_RISE),
  ];
  const g = new THREE.BufferGeometry().setFromPoints(positions);
  g.setIndex([0, 1, 4, 1, 5, 4, 2, 5, 4, 2, 3, 5, 0, 4, 2, 1, 3, 5]);
  g.computeVertexNormals();
  return g;
}

export function chevrons(s: number, x: number, count: number, surface: (at: number, offset: number) => THREE.Vector3,
  paint?: THREE.ColorRepresentation, spacing = 1.48, length = 1, endScale = 1) {
  const parts: Part[] = [];
  for (let i = 0; i < count; i++) {
    const at = s + i * spacing;
    const scale = i >= count - 2 ? endScale : 1, w = 1.1 * scale, l = length * scale;
    const a = surface(at, x - w), b = surface(at + 0.67 * l, x), c = surface(at, x + w);
    const d = surface(at + 0.43 * l, x - w), e = surface(at + 1.10 * l, x), f = surface(at + 0.43 * l, x + w);
    const g = new THREE.BufferGeometry().setFromPoints([a, b, d, b, e, d, b, c, e, c, f, e]);
    g.computeVertexNormals();
    parts.push([g, paint ?? (i % 2 ? "#f0ffdf" : "#76ffda")]);
  }
  return parts;
}

const add = (parts: Part[], g: THREE.BufferGeometry, color: THREE.ColorRepresentation) => {
  const plain = g.index ? g.toNonIndexed() : g;
  if (plain !== g) g.dispose();
  parts.push([plain, color]);
};

function cactus(): Part[] {
  const make = (r: number, h: number, x: number, y: number, angle = 0) =>
    new THREE.CylinderGeometry(r * 0.82, r, h, 6).rotateZ(angle).translate(x, y, 0);
  return [
    [make(0.24, 2.5, 0, 1.25), "#498663"],
    [make(0.15, 0.72, -0.32, 1.08, -Math.PI / 2.8), "#619869"],
    [make(0.145, 0.72, -0.63, 1.51), "#619869"],
    [make(0.13, 0.6, 0.34, 1.56, Math.PI / 2.9), "#427956"],
    [make(0.12, 0.58, 0.58, 1.97), "#427956"],
  ];
}

function pole(): Part[] {
  return [
    [new THREE.CylinderGeometry(0.075, 0.16, 6.4, 6).translate(0, 3.2, 0), "#8c5e48"],
    [new THREE.BoxGeometry(2.1, 0.13, 0.15).translate(0, 5.92, 0), "#785440"],
    ...[-0.82, 0.82].map((x): Part => [new THREE.CylinderGeometry(0.09, 0.11, 0.2, 6).translate(x, 6.06, 0), "#eee6d7"]),
  ];
}

function sign(): Part[] {
  return [
    [new THREE.CylinderGeometry(0.055, 0.07, 2.5, 6).translate(0, 1.25, 0), "#765e53"],
    [new THREE.BoxGeometry(0.95, 0.95, 0.12).rotateZ(Math.PI / 4).translate(0, 2.5, 0), "#f1bc58"],
    [new THREE.BoxGeometry(0.16, 0.62, 0.05).rotateZ(-0.35).translate(0, 2.5, 0.08), "#695549"],
  ];
}

const sceneryParts = {
  cactus,
  pole,
  sign,
  rock: (): Part[] => [[new THREE.DodecahedronGeometry(1), "#ad7960"]],
};

function drivingSurface(parts: Part[], start: number) {
  const end = start + PIECE_LENGTH;
  const positions = new Map<string, number[]>();
  const vertices = (color: string) => {
    let batch = positions.get(color);
    if (!batch) positions.set(color, batch = []);
    return batch;
  };
  const mark = (s: number, length: number, lo: number, hi: number, y: number, color: string) => {
    const first = Math.max(start, s), last = Math.min(end, s + length);
    if (last <= first) return;
    const segments = Math.ceil((last - first) / 3), batch = vertices(color);
    let x = center(first), h = height(first) + y, at = first;
    for (let i = 1; i <= segments; i++) {
      const next = first + (last - first) * i / segments, nx = center(next), nh = height(next) + y;
      batch.push(x + lo, h, -at, x + hi, h, -at, nx + lo, nh, -next,
        x + hi, h, -at, nx + hi, nh, -next, nx + lo, nh, -next);
      x = nx;
      h = nh;
      at = next;
    }
  };
  for (const side of [-1, 1]) {
    const edge = side * (ROAD_HALF - 0.23), line = side * LANE / 2;
    mark(start, PIECE_LENGTH, edge - 0.077, edge + 0.077, 0.031, "#fff0ce");
    if (start > 0) for (let at = Math.floor(start / 9) * 9; at < end; at += 9) {
      mark(at, 3, line - 0.065, line + 0.065, 0.032, "#fff4dc");
    }
    for (let at = Math.floor(start / 3) * 3; at < end; at += 3) {
      const curvature = center(at - 4) - 2 * center(at) + center(at + 4);
      if (curvature * side < -0.026) {
        const kerb = side * (ROAD_HALF + 0.15);
        mark(at, 3, kerb - 0.13, kerb + 0.13, 0.030, at % 6 === 0 ? "#bb493b" : "#f6e3c9");
      }
    }
  }
  const pebbles = ["#ae896c", "#e2c298", "#edcfaa"].map(vertices);
  const r = rand(start + 23842);
  for (let i = 0; i < 94; i++) {
    const side = i % 2 ? 1 : -1, x = side * (ROAD_HALF + 0.28 + r() * 1.49);
    const at = start + r() * (PIECE_LENGTH - 0.22), size = 0.045 + r() * 0.135, next = at + size * 1.25;
    const across = center(at) + x, y = height(at) - 0.059;
    pebbles[i % 3].push(across - size, y, -at, across + size, y, -at, center(next) + x, height(next) - 0.059, -next);
  }
  for (const [paint, batch] of positions) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(batch, 3));
    geometry.computeVertexNormals();
    add(parts, geometry, paint);
  }
}

function asphaltWear(start: number) {
  const positions: number[] = [], colors: number[] = [];
  const asphalt = new THREE.Color(EXIT_ASPHALT), shade = new THREE.Color();
  const spacing = start === 0 ? 2 : PIECE_LENGTH / STEPS;
  const vertex = (s: number, x: number, darkness: number) => {
    const low = Math.floor(s / spacing) * spacing;
    const y = lerp(height(low), height(low + spacing), (s - low) / spacing) + 0.011;
    positions.push(lerp(center(low), center(low + spacing), (s - low) / spacing) + x, y, -s);
    shade.copy(asphalt).multiplyScalar(1 - darkness);
    colors.push(shade.r, shade.g, shade.b);
  };
  const random = rand(9277 + start);
  for (let i = 0; i < 52; i++) {
    const at = start + 2 + random() * (PIECE_LENGTH - 4);
    const x = i < 6 ? (i % 2 ? -1 : 1) * (4.8 + random() * 0.5)
      : laneOffset(i % 3) + (i % 2 ? -0.84 : 0.84) + (random() - 0.5) * 0.63;
    const l = 0.45 + random() * 0.98, w = 0.15 + random() * 0.26;
    const corners = [[at - l, x - w * 0.3], [at - l * 0.3, x + w],
      [at + l, x + w * 0.36], [at + l * 0.46, x - w]] as const;
    const shade = 0.03 + random() * 0.065;
    for (let j = 0; j < corners.length; j++) {
      vertex(at, x, shade);
      vertex(...corners[j], 0);
      vertex(...corners[(j + 1) % corners.length], 0);
    }
  }
  for (let i = 0; i < 128; i++) {
    const at = start + 0.28 + random() * (PIECE_LENGTH - 0.56);
    const x = (random() - 0.5) * (ROAD_HALF * 2 - 0.6), size = 0.035 + random() * 0.085;
    const shade = (random() - 0.45) * 0.12;
    vertex(at, x - size, shade);
    vertex(at, x + size * 0.7, shade * 0.35);
    vertex(at + size * 1.8, x + size * 0.1, shade * 0.65);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

const RICH_SHOULDER_PROPS_PER_SIDE = 3;
const RHYTHM_GAP = 76;

export function roadSceneryPerKm(tier: RoadTier) {
  // Regular rows and shoulder rocks. The irregular roadside groups are additional.
  const extra = tier === "rich" ? 2 * RICH_SHOULDER_PROPS_PER_SIDE : 0;
  return 1000 * (roadSceneryRows(tier) * (8 + PIECE_LENGTH / POLE_GAP) + extra) / PIECE_LENGTH;
}

function roadRhythm(parts: Part[], s: number, from: number, to: number) {
  const end = s + PIECE_LENGTH;
  for (let i = Math.max(1, Math.floor(s / RHYTHM_GAP)); i <= Math.ceil(end / RHYTHM_GAP); i++) {
    const at = i * RHYTHM_GAP + 7 * Math.sin(i * 2.6);
    if (at < Math.max(s, OPENING_SIGHTLINE) || at >= end || at >= from - 27 && at <= to + 12) continue;
    const r = rand(i * 881 + 909);
    const bend = center(at - 10) + center(at + 10) - center(at) * 2;
    const side = i % 2 ? 1 : -1, x = side * (ROAD_HALF + 2.8 + r() * 1.6);
    const base = ground(at, x, -0.09);
    if (i % 5 === 0) {
      const out = side * (ROAD_HALF + 6), gap = 22;
      for (let j = -1; j <= 1; j++) {
        const poleAt = at + j * gap, p = ground(poleAt, out, -0.07);
        for (const [g, paint] of pole()) add(parts, g.translate(p.x, p.y, p.z), paint);
        if (j < 1) add(parts, wire(poleAt, gap, out, out), "#735e53");
      }
    } else if (i % 5 === 1 && Math.abs(bend) > 0.30) {
      const out = -Math.sign(bend) * (ROAD_HALF + 2.2);
      const rail = new THREE.Color("#b8aa99");
      for (let j = -10; j < 10; j += 4) {
        const a = ground(at + j, out, 0.65), b = ground(at + j + 4, out, 0.65);
        const rise = b.clone().sub(a), mid = a.clone().lerp(b, 0.5);
        const beam = new THREE.BoxGeometry(0.19, 0.25, rise.length() + 0.04);
        beam.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), rise.normalize()));
        add(parts, beam.translate(mid.x, mid.y, mid.z), rail);
        add(parts, new THREE.BoxGeometry(0.11, 0.75, 0.12).translate(a.x, a.y - 0.38, a.z), "#837565");
      }
      const cap = ground(at + 10, out, 0.65);
      add(parts, new THREE.BoxGeometry(0.11, 0.75, 0.12).translate(cap.x, cap.y - 0.38, cap.z), "#837565");
    } else if (i % 5 === 2) {
      for (let j = 0; j < 2; j++) {
        const p = ground(at + j * 2.1, x + side * j * 0.62, -0.09), scale = 0.69 - j * 0.24;
        for (const [g, paint] of cactus()) add(parts, g.scale(scale, scale, scale).rotateY(i).translate(p.x, p.y, p.z), paint);
      }
    } else if (i % 5 === 3) {
      const g = new THREE.DodecahedronGeometry(1, 0).scale(1.35, 0.69, 1.02).rotateY(i);
      add(parts, g.translate(base.x, base.y + 0.23, base.z), "#b28166");
    } else {
      add(parts, new THREE.BoxGeometry(0.14, 1.38, 0.16).translate(base.x, base.y + 0.69, base.z), "#83827a");
      add(parts, new THREE.BoxGeometry(0.37, 0.43, 0.10).translate(base.x, base.y + 1.25, base.z + 0.09), "#c6dec5");
      add(parts, new THREE.BoxGeometry(0.22, 0.052, 0.035).translate(base.x, base.y + 1.35, base.z + 0.15), "#527369");
    }
  }
}

/** Place the feathered shadow on the same triangular sand surface as the streamed track. */
function shadowSample(s: number, x: number, tone: THREE.Color) {
  const i = Math.floor(s / (PIECE_LENGTH / STEPS)), step = PIECE_LENGTH / STEPS;
  const start = i * step, end = start + step;
  const j = ACROSS.findIndex((edge) => edge > Math.abs(x)) - 1;
  const side = Math.sign(x);
  const lo = side * ACROSS[j], hi = side * ACROSS[j + 1];
  const u = (s - start) / step, v = (x - lo) / (hi - lo);
  const a = ground(start, lo, -0.07), b = ground(end, lo, -0.07);
  const c = ground(start, hi, -0.07), d = ground(end, hi, -0.07);
  let triangle: THREE.Vector3[], weights: number[];
  if ((i + j) % 2) {
    if (u >= v) { triangle = [a, b, d]; weights = [1 - u, u - v, v]; }
    else { triangle = [a, c, d]; weights = [1 - v, v - u, u]; }
  } else if (u + v <= 1) { triangle = [a, b, c]; weights = [1 - u - v, u, v]; }
  else { triangle = [b, c, d]; weights = [1 - v, 1 - u, u + v - 1]; }
  const midS = -(triangle[0].z + triangle[1].z + triangle[2].z) / 3;
  const midX = triangle.reduce((sum, p) => sum + p.x - center(-p.z), 0) / 3;
  sandTone(midS, midX, j === 0, tone);
  return triangle[0].multiplyScalar(weights[0]).addScaledVector(triangle[1], weights[1])
    .addScaledVector(triangle[2], weights[2]);
}

function sunsetShadow(positions: number[], colors: number[], at: number, x: number, scale: number, tall: boolean) {
  const position: number[] = [], color: number[] = [];
  const tone = new THREE.Color(), shade = new THREE.Color("#9d706c");
  const length = scale * (tall ? 10 : 5.9), width = scale * (tall ? 0.60 : 0.80);
  for (let i = 0; i <= 8; i++) for (let j = -2; j <= 2; j++) {
    const t = i / 8, s = at + 0.35 - t * length;
    const across = x - Math.tan(ROAD_LOOK.sunAzimuth) * t * length + j * width * (1 + t * 0.6) / 2;
    const p = shadowSample(s, across, tone);
    const falloff = (1 - smoothstep(Math.abs(j) / 2, 0.10, 1)) * (1 - smoothstep(t, 0.16, 1)) * smoothstep(t, -0.07, 0.12);
    position.push(p.x, p.y + 0.013, p.z);
    tone.lerp(shade, falloff * 0.56);
    color.push(tone.r, tone.g, tone.b);
    if (i && j > -2) {
      const d = i * 5 + j + 2, c = d - 1, b = d - 5, a = c - 5;
      for (const index of [a, c, b, b, c, d]) {
        const v = index * 3;
        positions.push(position[v], position[v + 1], position[v + 2]);
        colors.push(color[v], color[v + 1], color[v + 2]);
      }
    }
  }
}

function canyonWalls(from: number, to: number, start: number, end: number, rich: boolean) {
  const positions: number[] = [], colours: number[] = [];
  const spacing = rich ? 4 : 8;
  const low = new THREE.Color("#854542"), middle = new THREE.Color("#a85b51");
  const high = new THREE.Color("#cc7760"), color = new THREE.Color();
  const profile = rich ? [0, 0.30, 0.42, 0.65, 0.78, 1, 0.74, 0] : [0, 0.36, 0.70, 1, 0.71, 0];
  const steps = rich ? [0, 1.9, 1.5, 2.7, 2.4, 3.7, 9.5, 14] : [0, 2.2, 2.9, 3.9, 9.5, 14];
  const wall = (s: number, side: number, tier: number) => {
    const shape = Math.sin(s * 0.127 + side) * Math.cos(s * 0.047) + 0.37 * Math.sin(s * 0.61 + side * 4);
    const fade = smoothstep(s, start, start + 30) * (1 - smoothstep(s, end - 34, end));
    const x = side * (ROAD_HALF + 8 + 2 * shape + steps[tier]);
    return ground(s, x, -0.16 + fade * profile[tier] * (11.8 + 2 * Math.sin(s * 0.071 + side * 3) + 1.4 * shape));
  };
  const levels = profile.length;
  for (const side of [-1, 1]) for (let s = from; s < to;) {
    const next = Math.min(to, Math.floor(s / spacing + 1) * spacing);
    for (let j = 0; j < levels - 1; j++) {
      const a = wall(s, side, j), b = wall(next, side, j), c = wall(s, side, j + 1), d = wall(next, side, j + 1);
      const tone = j === 0 || rich && j === 2 ? low : j === levels - 3 ? high : middle;
      for (let face = 0; face < 2; face++) {
        color.copy(tone).multiplyScalar(0.85 + 0.25 * (0.5 + 0.5 * Math.sin(s * 0.243 + j * 2 + side + face)));
        for (const p of face ? (side < 0 ? [c, b, d] : [c, d, b]) : (side < 0 ? [a, b, c] : [a, c, b])) {
          positions.push(p.x, p.y, p.z);
          colours.push(color.r, color.g, color.b);
        }
      }
    }
    s = next;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  return geometry;
}

function routeScenery(index: number, from: number, to: number, rich: boolean, sunset: boolean) {
  const parts: Part[] = [], r = rand(621 + index * 179);
  const shadowPositions: number[] = [], shadowColors: number[] = [];
  const s = index * PIECE_LENGTH;
  roadRhythm(parts, s, from, to);
  if (rich || sunset) {
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const at = s + 7 + i * 14 + r() * 6, tall = (i + Number(side > 0)) % 2 === 0;
      if (!rich && !tall) continue;
      if (sunset && at < to && !rich) continue;
      const inCanyon = at >= from && at <= to;
      const offset = side * (inCanyon ? 8.9 + r() * 2.2 : rich ? ROAD_HALF + 15 + r() * 45 : 11.9 + r() * 18);
      const base = ground(at, offset, -0.075), scale = tall ? 0.73 + r() * 0.96 : 0.42 + r() * 1.15;
      const shape = tall ? cactus() : sceneryParts.rock();
      for (const [geometry, paint] of shape) {
        geometry.scale(scale, tall ? scale * (sunset ? 1.47 : 1) : scale * 0.71, scale)
          .rotateY(r() * 2).translate(base.x, base.y, base.z);
        add(parts, geometry, sunset && tall ? "#4f594b" : paint);
      }
      if (rich && at >= to) {
        sunsetShadow(shadowPositions, shadowColors, at, offset, scale, tall);
      } else if (!rich && sunset && tall) {
        const tips = [ground(at, offset - 0.30, -0.054), ground(at, offset + 0.30, -0.054),
          ground(at - 6.6 * scale, offset + 2.4 * scale, -0.054)];
        add(parts, new THREE.BufferGeometry().setFromPoints([tips[0], tips[2], tips[1]]), "#ae7a61");
      }
    }
  }
  if (rich) for (const side of [-1, 1]) for (let i = 0; i < RICH_SHOULDER_PROPS_PER_SIDE; i++) {
    const at = s + 6 + 19 * i + r() * 8;
    const x = side * (ROAD_HALF + 2.8 + r() * 1.85), size = 0.46 + 0.46 * r();
    const base = ground(at, x, -0.08);
    const rock = new THREE.DodecahedronGeometry(size, 0)
      .scale(1.12, 0.56 + 0.36 * r(), 0.81).rotateY(r() * 5);
    add(parts, rock.translate(base.x, base.y + size * 0.27, base.z), sunset ? "#825b53" : i % 2 ? "#b47655" : "#ba8b6a");
    if (at >= to) sunsetShadow(shadowPositions, shadowColors, at, x, size, false);
    if (i === 1) {
      const gravel = new THREE.IcosahedronGeometry(size * 0.52, 0).scale(1, 0.54, 0.83);
      add(parts, gravel.translate(base.x + side * 0.56, base.y + 0.08, base.z - 0.62), "#997151");
    }
  }
  if (rich) for (let at = s + POLE_FIRST + 11; at < s + PIECE_LENGTH; at += POLE_GAP) {
    const base = ground(at, -poleOffset(at) - 3, -0.07);
    for (const [geometry, color] of pole()) add(parts, geometry.translate(base.x, base.y, base.z), color);
  }
  if (!parts.length) return;
  const scenery = colourMerge(parts);
  if (!shadowPositions.length) return scenery;
  const shadows = new THREE.BufferGeometry();
  shadows.setAttribute("position", new THREE.Float32BufferAttribute(shadowPositions, 3));
  shadows.setAttribute("color", new THREE.Float32BufferAttribute(shadowColors, 3));
  shadows.computeVertexNormals();
  const combined = mergeGeometries([scenery, shadows], false)!;
  scenery.dispose();
  shadows.dispose();
  return combined;
}

const FEATURE_OFFSET = 16;
export const GATE_CLEAR_AFTER = 12;

function featureGeometry({ kind, s, x }: Feature) {
  const parts: Part[] = [];
  if (kind === "boost") {
    add(parts, ribbon(s - 2.9, 5.8, x - 1.26, x + 1.26, 0.022, 4), "#505b5d");
    for (const side of [-1, 1]) {
      const edge = x + side * 1.45;
      for (const at of [s - 2.8, s + 1.65]) {
        add(parts, ribbon(at, 1.15, edge - 0.038, edge + 0.038, 0.045, 1), "#7faeaa");
      }
    }
    parts.push(...chevrons(s - 2.75, x, 4, (u, offset) => point(u, offset, 0.075)));
  } else if (kind === "ramp") {
    add(parts, wedge(s, x), "#d66a3d");
    parts.push(...chevrons(s - 1.5, x, 2, (u, offset) =>
      rampTop(u, offset, 0.045 + (u - s + RAMP_LENGTH / 2) / RAMP_LENGTH * RAMP_RISE)));
  }
  return parts.length ? colourMerge(parts) : undefined;
}

export class Track {
  readonly group = new THREE.Group();
  readonly pieces = new Map<number, TrackPiece>();
  private material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  released = 0;
  private scheduled = new Map<number, Feature>();
  private feedbackEnd = 0;
  private canyonStart = Infinity;
  private canyonEnd = Infinity;
  private tier: RoadTier = "lite";

  private bare = false;

  get clearAfter() { return this.feedbackEnd; }

  /** Another look draws the road (real/desert/): only what lies on it is kept then, no shapes are made. Each piece of them took up to a tenth of a second in the middle of the drive, for nobody. */
  setBare(on: boolean) {
    if (this.bare === on) return;
    this.bare = on;
    for (const index of this.pieces.keys()) this.prepare(index);
  }

  setTier(tier: RoadTier) {
    if (this.tier === tier) return;
    this.tier = tier;
    for (const index of this.pieces.keys()) this.prepare(index);
  }

  setCanyon(start: number, end = Infinity) {
    const changedFrom = Math.min(start === this.canyonStart ? Infinity : start, end === this.canyonEnd ? Infinity : end - 34);
    this.canyonStart = start;
    this.canyonEnd = end;
    for (const index of this.pieces.keys()) if ((index + 1) * PIECE_LENGTH > changedFrom) this.prepare(index);
  }

  feedbackClear(position: number) { return position >= this.feedbackEnd; }

  scheduleFeedback(gate: number, index: number, from = -Infinity) {
    this.feedbackEnd = gate + GATE_CLEAR_AFTER;
    // Add a feature while it is distant, and wait for the whole feature to pass before opening another gate.
    if (index % 6 !== 2 || gate + FEATURE_OFFSET - 3 - from < 40) return;
    const r = rand(409 + index * 71);
    const s = gate + FEATURE_OFFSET;
    const feature: Feature = { kind: "boost", s, x: laneOffset(Math.floor(r() * 3)), hit: false, phase: r() };
    this.feedbackEnd = s + Math.max(3.2, RAMP_LENGTH / 2 + 0.2);
    const pieceIndex = Math.floor(s / PIECE_LENGTH);
    this.scheduled.set(pieceIndex, feature);
    const piece = this.pieces.get(pieceIndex);
    if (piece) this.addFeature(piece, feature);
  }

  private addFeature(piece: TrackPiece, feature: Feature) {
    piece.features.push(feature);
    if (this.bare) return;
    const geometry = featureGeometry(feature);
    if (!geometry) return;
    const original = piece.mesh.geometry;
    piece.mesh.geometry = mergeGeometries([original, geometry], false)!;
    original.dispose();
    geometry.dispose();
  }

  constructor(private readonly opening?: RoadOpening, private readonly exit = ROAD_EDITION.edge) {}

  stream(distance: number) {
    const current = Math.floor(distance / PIECE_LENGTH);
    const first = Math.max(0, current - 1), last = current + 4;
    let changed = false;
    for (const index of this.pieces.keys()) if (index < first || index > last) {
      this.release(index);
      changed = true;
    }
    for (let i = first; i <= last; i++) if (!this.pieces.has(i)) {
      this.prepare(i);
      changed = true;
    }
    return changed;
  }

  prepare(index: number) {
    if (this.bare) {
      const prior = this.pieces.get(index), feature = this.scheduled.get(index);
      prior?.mesh.removeFromParent();
      prior?.mesh.geometry.dispose();
      this.pieces.set(index, { index, features: feature ? [feature] : [], vergeVertices: 0, terrainStart: 0, obstacles: [],
        mesh: new THREE.Mesh(new THREE.BufferGeometry(), this.material) });
      return;
    }
    const prepared = this.opening?.[index];
    const { geometry, ...pieceData } = prepared
      ? { ...prepared, geometry: prepared.geometry.clone(), features: prepared.features.map((feature) => ({ ...feature })) }
      : Track.build(index, undefined, this.exit);
    const start = index * PIECE_LENGTH, end = start + PIECE_LENGTH;
    const from = Math.max(this.canyonStart, start), to = Math.min(this.canyonEnd, end);
    const rich = this.tier === "rich", sunset = end > this.canyonEnd;
    const surfaces = [geometry];
    if (to > from) surfaces.push(canyonWalls(from, to, this.canyonStart, this.canyonEnd, rich));
    const scenery = routeScenery(index, this.canyonStart, this.canyonEnd, rich, sunset);
    if (scenery) surfaces.push(scenery);
    const full = surfaces.length === 1 ? geometry : mergeGeometries(surfaces, false)!;
    if (full !== geometry) for (const part of surfaces) part.dispose();
    const prior = this.pieces.get(index);
    if (prior) {
      prior.mesh.removeFromParent();
      prior.mesh.geometry.dispose();
    }
    const piece = { ...pieceData, index, mesh: new THREE.Mesh(full, this.material) };
    const feature = this.scheduled.get(index);
    if (feature) this.addFeature(piece, feature);
    this.pieces.set(index, piece);
    this.group.add(piece.mesh);
  }

  private release(index: number) {
    const piece = this.pieces.get(index);
    if (!piece) return;
    piece.mesh.removeFromParent();
    piece.mesh.geometry.dispose();
    this.pieces.delete(index);
    this.scheduled.delete(index);
    this.released++;
  }

  dispose() {
    for (const index of this.pieces.keys()) this.release(index);
    this.material.dispose();
    this.scheduled.clear();
  }

  static opening(meadow?: THREE.Color, edge = ROAD_EDITION.edge): RoadOpening {
    return [0, 1, 2].map((index) => Track.build(index, meadow, edge));
  }

  /** Reuse the opening's asphalt and props, with town terrain fitted between the meadow flanks. */
  static previewParts(opening: RoadOpening, meadow: THREE.Color) {
    const apron = terrain(-EXIT_MEADOW.apron, EXIT_MEADOW.apron, meadow, true);
    const tail = terrain(EXIT_PREVIEW_LENGTH, PIECE_LENGTH, meadow, true);
    const parts = opening.flatMap(({ geometry, terrainStart }, index) => {
      const strip = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(geometry.attributes)) {
        strip.setAttribute(name, new THREE.BufferAttribute(attribute.array.subarray(0, terrainStart * attribute.itemSize), attribute.itemSize));
      }
      return [strip, terrain(index * PIECE_LENGTH, PIECE_LENGTH, meadow, true)];
    });
    return [apron, ...parts, tail];
  }

  /** Share the first desert shoulder and its largest silhouettes across the secondary previews. */
  static secondaryDetail(first: PieceGeometry) {
    const shoulder = terrain(0, PIECE_LENGTH, undefined, false, true);
    const landmarks = first.obstacles.filter(({ kind }) => kind === "pole").slice(0, 1);
    const parts = landmarks.map(({ start, end }) => {
      const geometry = new THREE.BufferGeometry();
      for (const [name, attribute] of Object.entries(first.geometry.attributes)) {
        geometry.setAttribute(name, new THREE.BufferAttribute(attribute.array.subarray(start * attribute.itemSize, end * attribute.itemSize), attribute.itemSize));
      }
      return geometry;
    });
    const detail = mergeGeometries([shoulder, ...parts], false)!;
    // The shared pole sits beyond this narrower shoulder. Extend only its foot
    // into the meadow, keeping the crossarm in place for the driving handoff.
    const positions = detail.getAttribute("position");
    const base = ground(POLE_FIRST, poleOffset(POLE_FIRST)).y;
    for (let i = shoulder.getAttribute("position").count; i < positions.count; i++) {
      if (positions.getY(i) < base) positions.setY(i, EXIT_MEADOW.y - CREST_HEIGHT - 0.1);
    }
    shoulder.dispose();
    parts.forEach((part) => part.dispose());
    return detail;
  }

  private static build(index: number, meadow?: THREE.Color, edge: RoadEdge = ROAD_EDITION.edge): PieceGeometry {
    const s = index * PIECE_LENGTH;
    const r = rand(317 + index * 1709);
    const parts: Part[] = [], features: Feature[] = [], scenery: Scenery[] = [];
    const obstacleParts: TrackPiece["obstacles"] = [];
    const strip = (x0: number, x1: number, y: number, color: string) => add(parts, ribbon(s, PIECE_LENGTH, x0, x1, y, STEPS), color);
    if (index > 0) {
      strip(-ROAD_HALF, ROAD_HALF, 0, EXIT_ASPHALT);
    }
    drivingSurface(parts, s);
    for (let at = POLE_FIRST; at < PIECE_LENGTH; at += POLE_GAP) {
      scenery.push({ kind: "pole", s: s + at, x: poleOffset(s + at), seed: r() });
      add(parts, wire(s + at), "#6a5a50");
      if (s + at < OPENING_SIGHTLINE) obstacleParts.push({ kind: "wire", start: parts.length - 1, end: parts.length });
    }
    // Reflectors measure out the run at fixed world distances, across piece seams.
    for (const side of [-1, 1]) for (let at = Math.ceil((s - 9) / 10) * 10 + 9; at < s + PIECE_LENGTH; at += 10) {
      if (at === 9 || at === 23 || at === 44) continue; // Shared opening reflectors.
      const base = ground(at, side * (ROAD_HALF + 1.2), -0.07);
      add(parts, new THREE.BoxGeometry(0.14, 0.84, 0.12).translate(base.x, base.y + 0.42, base.z), "#f4ecdc");
      add(parts, new THREE.BoxGeometry(0.16, 0.14, 0.14).translate(base.x, base.y + 0.84, base.z), "#c34e3d");
    }
    // Sand the wind has carried onto the edge of the asphalt.
    for (let j = 0; j < 5; j++) {
      const side = j % 2 ? 1 : -1, at = s + r() * (PIECE_LENGTH - 9), reach = 0.5 + r() * 1.1, long = 3 + r() * 5;
      const edge = side * (ROAD_HALF + 0.05);
      const tongue = new THREE.BufferGeometry().setFromPoints(side < 0
        ? [point(at, edge, 0.012), point(at + long, edge, 0.012), point(at + long * (0.3 + r() * 0.4), edge - side * reach, 0.012)]
        : [point(at, edge, 0.012), point(at + long * (0.3 + r() * 0.4), edge - side * reach, 0.012), point(at + long, edge, 0.012)]);
      tongue.computeVertexNormals();
      add(parts, tongue, ROAD_LOOK.sand[j % 3]);
    }
    // Scrub and stones scattered over the nearer sand.
    for (let j = 0; j < 14; j++) {
      const side = j % 2 ? 1 : -1, out = 7.8 + r() * r() * 46, size = 0.26 + r() * 0.5;
      const at = s + r() * PIECE_LENGTH;
      const base = ground(at, sightlineOffset(at, side * out, 21));
      const bush = j % 7 === 6
        ? new THREE.DodecahedronGeometry(size * 0.7, 0).scale(1.3, 0.55, 1)
        : new THREE.IcosahedronGeometry(size, 0).scale(1.25, 0.62, 1.1);
      add(parts, bush.rotateY(r() * 6).translate(base.x, base.y + size * 0.3, base.z),
        j % 7 === 6 ? "#b98567" : ROAD_LOOK.scrub[j % 3 ? 0 : 1]);
    }
    if (index % 3 === 1) scenery.push({ kind: "sign", s: s + 46, x: -8.3, seed: r() });
    for (const side of [-1, 1]) for (let j = 0; j < 4; j++) scenery.push({
      kind: (j + Number(side > 0)) % 2 ? "cactus" : "rock", s: s + 6 + j * 14 + r() * 6,
      x: side * (j < 3 ? 7.7 + r() * 4.5 : 16 + r() * 18), seed: r(),
    });
    // Scenery is fixed for the lifetime of a piece. Fold it into the road mesh to save separate draws.
    for (const { kind, s: at, x, seed } of scenery) {
      const k = kind === "rock" ? 0.36 + seed * 1.4 : kind === "pole" ? 1 : 0.78 + seed * 0.66;
      const offset = kind === "pole" ? x : sightlineOffset(at, x, 23 + k);
      const base = ground(at, offset, kind === "rock" ? 0.1 : -0.07);
      const firstPart = parts.length;
      for (const [geometry, color] of sceneryParts[kind]()) {
        add(parts, geometry.scale(k, kind === "rock" ? k * 0.65 : k, k)
          .rotateY(kind === "pole" ? 0 : seed * 5).translate(base.x, base.y, base.z), color);
      }
      if (at < OPENING_SIGHTLINE && (kind === "cactus" || kind === "pole")) {
        obstacleParts.push({ kind, start: firstPart, end: parts.length });
      }
    }
    const offsets = [0];
    if (obstacleParts.length) for (const [part] of parts) {
      offsets.push(offsets[offsets.length - 1] + (part.index?.count ?? part.attributes.position.count));
    }
    const built = [colourMerge(parts)];
    let vergeVertices = 0, stripVertices = 0;
    if (index === 0) {
      const { strip, verge } = makeExitGeometry(edge);
      vergeVertices = verge.attributes.position.count;
      stripVertices = strip.attributes.position.count + vergeVertices;
      built.unshift(verge, strip);
    }
    const obstacles = obstacleParts.map(({ kind, start, end }) =>
      ({ kind, start: offsets[start] + stripVertices, end: offsets[end] + stripVertices }));
    built.push(asphaltWear(s));
    const terrainStart = built.reduce((count, part) => count + part.attributes.position.count, 0);
    if (index === 0 && meadow) built.push(terrain(-EXIT_MEADOW.apron, EXIT_MEADOW.apron, meadow, true));
    built.push(terrain(s, PIECE_LENGTH, meadow));
    const geometry = mergeGeometries(built, false)!;
    built.forEach((g) => g.dispose());
    return { geometry, features, vergeVertices, terrainStart, obstacles };
  }
}
