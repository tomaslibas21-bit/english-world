import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROAD_EDGES, ROAD_EDITION, type RoadEdge } from "../../content/road";
import { ROAD_LOOK } from "../road/look";
import { groundPalette } from "./styled";
import { colourMerge, textTexture, type Colliders } from "./util";

const { edge: primary } = ROAD_EDITION;
export const exitAsphalt = () => groundPalette().road;
const townHasEdgeLines = true;
const { lerp, smoothstep } = THREE.MathUtils;
export const CREST_DISTANCE = 32;
export const ASPHALT_END = 2.3 - CREST_DISTANCE;
export const CREST_HEIGHT = 1.32;
export const ROAD_HALF = 6.3;
export const LANE = 4;
export const EXIT_SHARED_LENGTH = 64;
export const EXIT_VERGE = 34;
export const EXIT_ASPHALT = "#5b626b";
export const EXIT_HAZE = { near: 120, far: 180 };
export const EXIT_PREVIEW_LENGTH = 3 * EXIT_SHARED_LENGTH;
export const EXIT_MEADOW = { coastVerge: 22, coastBlend: 38, blend: 46, cut: 48, edge: 52, y: -0.05, apron: 20, blendEnd: 240, cutEnd: 244 };

export function exitFrame(edge: RoadEdge) {
  const nx = Math.sin(edge.outward), nz = Math.cos(edge.outward);
  const yaw = edge.outward - Math.PI;
  const origin = new THREE.Vector3(edge.x + nx * CREST_DISTANCE, CREST_HEIGHT, edge.z + nz * CREST_DISTANCE);
  const toTown = new THREE.Matrix4().makeRotationY(yaw).setPosition(origin);
  return { nx, nz, origin, toTown, toLocal: toTown.clone().invert(),
    rotation: new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw) };
}

const frames = new Map(ROAD_EDGES.map((edge) => [edge.id, exitFrame(edge)]));
export const frameFor = (edge: RoadEdge) => frames.get(edge.id)!;
const { nx, nz, origin, toTown: exitToTown } = frameFor(primary);
export { exitToTown };
export const townToExit = frameFor(primary).toLocal;

export function exitCoordinates(x: number, z: number, edge = primary) {
  const { nx, nz, origin } = frameFor(edge);
  const dx = x - origin.x, dz = z - origin.z;
  return { s: dx * nx + dz * nz, x: dz * nx - dx * nz };
}

export function approachZ(edge: RoadEdge, x: number) {
  const bend = edge.bend;
  if (!bend) return edge.z;
  const t = THREE.MathUtils.clamp((x - bend.from) / (bend.to - bend.from), 0, 1);
  return lerp(bend.streetZ, edge.z, t * t * (3 - 2 * t));
}

export const roadCenter = (s: number) => (7 * Math.sin(s / 55) + 3 * Math.sin(s / 24)) * smoothstep(s, 0, 50);
export const roadHeight = (s: number) => s < 0 ? -CREST_HEIGHT * (1 - smoothstep(s, ASPHALT_END, 0))
  : (1.1 * Math.sin(s / 31) + 0.7 * Math.sin(s / 71)) * smoothstep(s, 5, 60) - 0.75 * Math.sin(Math.PI * smoothstep(s, 0, 52));
export const exitHalf = (s: number, edge = primary) => lerp(edge.width / 2, ROAD_HALF, smoothstep(s, ASPHALT_END, -4));
export function exitHeight(x: number, z: number) {
  const edge = asphaltExit(x, z);
  return edge ? CREST_HEIGHT + roadHeight(Math.min(exitCoordinates(x, z, edge).s, 0)) : 0;
}

export function asphaltExit(x: number, z: number) {
  return ROAD_EDGES.find((edge) => {
    const p = exitCoordinates(x, z, edge);
    const bend = edge.bend;
    if (bend && p.s < ASPHALT_END) {
      return (x - bend.from) * Math.sign(edge.outward) >= 0 && Math.abs(z - approachZ(edge, x)) <= edge.width / 2;
    }
    return p.s >= ASPHALT_END && p.s <= 4 && Math.abs(p.x) <= exitHalf(p.s, edge);
  });
}

export function onExitAsphalt(x: number, z: number) {
  return !!asphaltExit(x, z);
}

export function keepOnExit(point: { x: number; z: number }, radius: number, edge: RoadEdge) {
  const { nx, nz } = frameFor(edge);
  const { s, x } = exitCoordinates(point.x, point.z, edge);
  const wide = exitHalf(s, edge) - radius;
  const side = THREE.MathUtils.clamp(x, -wide, wide);
  point.x -= (side - x) * nz;
  point.z += (side - x) * nx;
}

/** Squeeze the road-facing side of a hill onto the flank, keeping its far edge and peak where there is room. */
export function shapeExitHill(geometry: THREE.BufferGeometry, x: number, z: number, halfX: number, halfZ: number) {
  const p = exitCoordinates(x, z);
  const far = p.s + Math.abs(nx) * halfX + Math.abs(nz) * halfZ;
  const half = Math.abs(nz) * halfX + Math.abs(nx) * halfZ;
  const center = Math.abs(p.x);
  const side = p.x < 0 ? -1 : 1;
  const verge = side > 0 ? EXIT_MEADOW.coastVerge : EXIT_VERGE;
  if (far < 0 || center - half >= verge) return;
  const peak = Math.max(center, verge + half * 0.18);
  const edge = Math.max(center + half, peak + half * 0.5);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const vx = positions.getX(i), vz = positions.getZ(i);
    const lateral = exitCoordinates(vx, vz).x;
    const offset = (lateral * side - center) / half;
    const flank = offset < 0 ? lerp(peak, verge, -offset) : lerp(peak, edge, offset);
    const shift = side * flank - lateral;
    positions.setX(i, vx - shift * nz);
    positions.setZ(i, vz + shift * nx);
  }
  geometry.computeVertexNormals();
}

/** The low coastal ridge between the road and the beach, rising beside the crest and joining the west hills. */
export function makeCoastalRidge() {
  // Distance along the road, lateral position of the ridge, and height above the meadow.
  const profile = [[-29, 29, 0], [-20, 27, 1.4], [-12, 25, 4.4], [-4, 24, 7.8], [9, 25, 11.3],
    [24, 27, 12.4], [39, 30, 12.1], [59, 37, 10.6], [81, 42, 9.3], [102, 44, 5.6], [126, 43, 0]];
  const rows = profile.map(([s, ridge, height]) => {
    // Set the inner slope back through the opening chase, keeping the crest and the end rows.
    const setback = smoothstep(s, -29, -12) * (1 - smoothstep(s, 59, 102));
    const foot = roadCenter(s) + exitHalf(s) + lerp(3, 12, setback);
    const points = [[foot, 0], [lerp(foot, ridge, 0.45), 0.55], [ridge, 1], [ridge + 9, 0.84], [ridge + 26, 0]];
    return points.map(([x, fraction]) => {
      // The parallel Harbor Road opening passes through this ridge's outer flank.
      const harbor = smoothstep(Math.abs(x - 31), 7, 13);
      return new THREE.Vector3(x, EXIT_MEADOW.y - CREST_HEIGHT - 0.08 + height * fraction * harbor, -s);
    });
  });
  const vertices: THREE.Vector3[] = [], uv: number[] = [];
  for (let i = 1; i < rows.length; i++) for (let j = 1; j < rows[i].length; j++) {
    const a = rows[i - 1][j - 1], b = rows[i - 1][j], c = rows[i][j - 1], d = rows[i][j];
    const triangles = (i + j) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c];
    vertices.push(...triangles);
    for (const p of triangles) uv.push(p.x / 70, -p.z / 155);
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(vertices);
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry.applyMatrix4(exitToTown);
}

export const exitPostTops = [-1, 1].map((side) =>
  new THREE.Vector3(roadCenter(9) + side * (ROAD_HALF + 1.05), roadHeight(9) + 1.02, -9));

/** The connecting asphalt and its incoming verge, in road-local coordinates. */
export function makeExitGeometry(edge = primary) {
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  const verge: typeof parts = [];
  const palette = groundPalette();
  const town = new THREE.Color(palette.grass);
  const sand = new THREE.Color(ROAD_LOOK.sand[0]);
  const shoulder = new THREE.Color(ROAD_LOOK.shoulder);
  const road = new THREE.Color(EXIT_ASPHALT);
  const townRoad = new THREE.Color(exitAsphalt());
  const sections = [ASPHALT_END, -28, -24, -20, -16, -12, -8, -4, 0, ...Array.from({ length: 32 }, (_, i) => 2 * (i + 1))];
  const point = (s: number, x: number, lift: number) => new THREE.Vector3(roadCenter(s) + x, roadHeight(s) + lift, -s);
  const strip = (s: number, e: number, a: number, b: number, c: number, d: number, y: number,
    color: THREE.ColorRepresentation, into = parts) => {
    const tl = point(s, a, y), tr = point(s, b, y), bl = point(e, c, y), br = point(e, d, y);
    into.push([new THREE.BufferGeometry().setFromPoints([tl, tr, bl, tr, br, bl]), color]);
  };
  for (let i = 1; i < sections.length; i++) {
    const s = sections[i - 1], e = sections[i], half = exitHalf(s, edge), endHalf = exitHalf(e, edge);
    const desert = smoothstep((s + e) / 2, ASPHALT_END + 3, ASPHALT_END + 17);
    const vergeEdge = (distance: number) => lerp(edge.width / 2 + 3.1, EXIT_VERGE, smoothstep(distance, ASPHALT_END, -14));
    // Interpolate vertex colours so individual sections cannot appear as transverse bands.
    strip(s, e, -half, half, -endHalf, endHalf, 0, townRoad);
    const asphalt = parts[parts.length - 1][0];
    const colors = [s, s, e, s, e, e].flatMap((d) =>
      townRoad.clone().lerp(road, smoothstep(d, ASPHALT_END + 3, ASPHALT_END + 17)).toArray());
    asphalt.setAttribute("exitColor", new THREE.Float32BufferAttribute(colors, 3));
    for (const side of [-1, 1]) {
      const band = (a: number, b: number, c: number, d: number, y: number, color: THREE.ColorRepresentation, into = parts) => {
        if (side < 0) strip(s, e, -b, -a, -d, -c, y, color, into);
        else strip(s, e, a, b, c, d, y, color, into);
      };
      if (s < 0) {
        band(half, half + 1.25, endHalf, endHalf + 1.25, -0.018, shoulder);
        band(half + 1.25, vergeEdge(s), endHalf + 1.25, vergeEdge(e), -0.018, town.clone().lerp(sand, desert), verge);
      }
      const markStart = townHasEdgeLines ? ASPHALT_END : -20;
      if (s >= markStart) {
        const inset = (d: number) => lerp(0.5, 0.23, smoothstep(d, ASPHALT_END + 3, -8));
        band(half - inset(s) - 0.06, half - inset(s) + 0.06,
          endHalf - inset(e) - 0.06, endHalf - inset(e) + 0.06, 0.025, "#f4f4f0");
      }
    }
  }
  // The town's centre dashes branch into the two lane dividers.
  for (let s = ASPHALT_END; s < -12; s += 4.5) {
    const end = Math.min(s + 2.5, -12);
    strip(s, end, -0.09, 0.09, -0.09, 0.09, 0.027, palette.centerLine);
  }
  for (const side of [-1, 1]) for (let s = -14; s < EXIT_SHARED_LENGTH; s += 8) {
    const end = s + 3;
    const lane = (d: number) => side * LANE / 2 * smoothstep(d, -15, 0);
    strip(s, end, lane(s) - 0.045, lane(s) + 0.045, lane(end) - 0.045, lane(end) + 0.045, 0.026, "#eee6d7");
  }
  for (const s of [-18, -5, 9, 23, 44]) for (const side of [-1, 1]) {
    const base = point(s, (exitHalf(s, edge) + 1.05) * side, 0);
    parts.push([new THREE.BoxGeometry(0.14, 1.02, 0.18).translate(base.x, base.y + 0.51, base.z), "#efe0bb"]);
    parts.push([new THREE.BoxGeometry(0.11, 0.20, 0.028).translate(base.x, base.y + 0.81, base.z + 0.101), "#b65e38"]);
  }
  // Sloped talus, a sediment band and a sheer cap form two silhouettes on either shoulder.
  if (edge === primary) for (const [s, x, w, h, spin] of [[54, -27, 12, 5.6, 0.3], [62, -38, 17, 7.4, 0.8],
    [77, 34, 16, 5.8, 0.5], [81, 46, 22, 7.0, 0.1], [101, -52, 20, 7.6, 0.9], [114, 59, 27, 9.0, 0.2]]) {
    const base = point(s, x, -0.25);
    // Keep the shared mesas inside the valley and clear of the asphalt through its first bends.
    const clear = x > 0 ? 17 : 12;
    const width = Math.min(w * 0.78, (EXIT_VERGE - clear) / 2);
    base.x = THREE.MathUtils.clamp(base.x, -EXIT_VERGE + width, EXIT_VERGE - width);
    const tier = (bottom: number, top: number, y0: number, y1: number, colour: THREE.ColorRepresentation) =>
      parts.push([new THREE.CylinderGeometry(top, bottom, y1 - y0, 7).rotateY(spin)
        .scale(width, h, w).translate(base.x, base.y + (y0 + y1) * h / 2, base.z), colour]);
    tier(1, 0.57, 0, 0.51, ROAD_LOOK.rock[1]);
    tier(0.57, 0.56, 0.51, 0.60, ROAD_LOOK.sand[2]);
    tier(0.56, 0.48, 0.60, 1, ROAD_LOOK.rock[0]);
  }
  const tintRanges: { offset: number; colors: THREE.BufferAttribute }[] = [];
  let offset = 0;
  for (const [geometry] of parts) {
    const colors = geometry.getAttribute("exitColor") as THREE.BufferAttribute | undefined;
    if (colors) {
      tintRanges.push({ offset, colors });
      geometry.deleteAttribute("exitColor");
    }
    offset += geometry.index?.count ?? geometry.getAttribute("position").count;
  }
  const stripGeometry = colourMerge(parts);
  const tint = stripGeometry.getAttribute("color");
  for (const range of tintRanges) for (let i = 0; i < range.colors.count; i++) {
    tint.setXYZ(range.offset + i, range.colors.getX(i), range.colors.getY(i), range.colors.getZ(i));
  }
  return { strip: stripGeometry, verge: colourMerge(verge) };
}


/** Place street furniture outside the swept bends while preserving the street's seeded layout. */
export function clearRoadside(x: number, z: number, margin: number) {
  for (const edge of ROAD_EDGES) {
    if (!edge.bend || (x - edge.bend.from) * Math.sign(edge.outward) < 0
      || (x - edge.x) * Math.sign(edge.outward) > 0) continue;
    const center = approachZ(edge, x), side = z < center ? -1 : 1;
    const clearance = edge.width / 2 + margin;
    if (Math.abs(z - center) < clearance) z = center + side * clearance;
  }
  return z;
}

/** The flat part of a bend, painted into the town ground canvas. */
export function bendPoint(edge: RoadEdge, x: number, side: number): [number, number] {
  return [x, approachZ(edge, x) + side];
}

export function secondaryExitGeometry(edge: RoadEdge) {
  const { strip, verge } = makeExitGeometry(edge);
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  const row = (s: number, x: number, y: number) => new THREE.Vector3(roadCenter(s) + x, roadHeight(s) + y, -s);
  const band = (s: number, e: number, a: number, b: number, y: number, color: string) => {
    const tl = row(s, a, y), tr = row(s, b, y), bl = row(e, a, y), br = row(e, b, y);
    const geometry = new THREE.BufferGeometry().setFromPoints([tl, tr, bl, tr, br, bl]);
    geometry.computeVertexNormals();
    parts.push([geometry, color]);
  };
  const terrain = new THREE.Color(groundPalette().grass);
  for (let s = 0; s < EXIT_PREVIEW_LENGTH; s += 8) {
    for (const side of [-1, 1]) {
      const inner = side * (ROAD_HALF - 0.03), outer = side * (ROAD_HALF + 7);
      const low = (d: number) => new THREE.Vector3(roadCenter(d) + outer, -CREST_HEIGHT - 0.03, -d);
      const a = row(s, inner, -0.018), b = low(s), c = row(s + 8, inner, -0.018), d = low(s + 8);
      const geometry = new THREE.BufferGeometry().setFromPoints(side === 1 ? [a, b, c, b, d, c] : [b, a, d, a, c, d]);
      geometry.computeVertexNormals();
      parts.push([geometry, terrain]);
    }
  }
  for (let s = EXIT_SHARED_LENGTH; s < EXIT_PREVIEW_LENGTH; s += 8) {
    band(s, s + 8, -ROAD_HALF, ROAD_HALF, 0, EXIT_ASPHALT);
    for (const side of [-1, 1]) {
      band(s, s + 8, side * (ROAD_HALF - 0.23) - 0.06, side * (ROAD_HALF - 0.23) + 0.06, 0.025, "#f4f4f0");
      band(s, s + 3, side * LANE / 2 - 0.045, side * LANE / 2 + 0.045, 0.026, "#eee6d7");
    }
  }
  return [strip, verge, colourMerge(parts)];
}

export function makeExitSign(edge: RoadEdge = primary, colliders?: Colliders) {
  const { x, z, rot } = edge.sign;
  const root = new THREE.Group();
  root.name = edge === primary ? "desert-road-sign" : "desert-road-sign-" + edge.id;
  root.position.set(x, 0, z);
  root.rotation.y = rot;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 1.07), new THREE.MeshBasicMaterial({
    map: textTexture(edge.label, { bg: "#32594f", fg: "#fff7dc", border: "#fff7dc", w: 512, h: 134 }),
    side: THREE.DoubleSide, toneMapped: false,
  }));
  face.name = "desert-road-sign-face";
  face.position.set(0, 2.66, 0);
  const posts = colourMerge([-1.52, 1.52].map((offset) => {
    colliders?.addCircle(x + Math.cos(rot) * offset, z - Math.sin(rot) * offset, 0.11);
    return [new THREE.BoxGeometry(0.095, 2.25, 0.12).translate(offset, 1.125, 0), "#6e7c77"];
  }));
  root.add(face, new THREE.Mesh(posts, new THREE.MeshLambertMaterial({ vertexColors: true })));
  return root;
}

/** All parked signs use the same face and posts, in one instanced draw. */
export function batchExitSigns(signs: readonly THREE.Group[], town: THREE.Group) {
  const [face, posts] = signs[0].children as [THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>, THREE.Mesh];
  const image = face.material.map!.image as HTMLCanvasElement;
  const canvas = document.createElement("canvas");
  const footer = 8;
  canvas.width = image.width;
  canvas.height = image.height + footer;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(image, 0, 0);
  const color = posts.geometry.getAttribute("color");
  ctx.fillStyle = new THREE.Color(color.getX(0), color.getY(0), color.getZ(0)).getStyle();
  ctx.fillRect(0, image.height, image.width, footer);
  const inset = footer / canvas.height;
  const board = face.geometry.toNonIndexed().translate(face.position.x, face.position.y, face.position.z);
  const uv = board.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, inset + uv.getY(i) * (1 - inset));
  const legs = posts.geometry.clone();
  legs.deleteAttribute("color");
  const legUv = new Float32Array(2 * legs.getAttribute("position").count);
  for (let i = 0; i < legUv.length; i += 2) {
    legUv[i] = 0.5;
    legUv[i + 1] = inset / 2;
  }
  legs.setAttribute("uv", new THREE.BufferAttribute(legUv, 2));
  const geometry = mergeGeometries([board, legs], false)!;
  board.dispose();
  legs.dispose();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, alphaTest: 0.5, toneMapped: false });
  const batch = new THREE.InstancedMesh(geometry, material, signs.length);
  batch.name = "road-exit-signs";
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  signs.forEach((sign, index) => {
    sign.updateMatrix();
    const pose = sign.matrix.clone();
    const animate = (active: boolean) => {
      if (active) town.add(sign);
      else sign.removeFromParent();
      batch.setMatrixAt(index, active ? hidden : pose);
      batch.instanceMatrix.needsUpdate = true;
    };
    sign.userData.animateExitSign = animate;
    animate(false);
  });
  return batch;
}
