import * as THREE from "three";
import { boxGeo, colourMerge } from "./util";

export type CafePart = [THREE.BufferGeometry, THREE.ColorRepresentation];
type Point = [number, number, number];

function surface(points: Point[], indices: number[]) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Open-bottom pastry dome. The tray hides the unbaked underside. */
function dome(rx: number, rz: number, height: number, sides: number, tiers: number) {
  const points: Point[] = [[0, height, 0]];
  const indices: number[] = [];
  for (let level = 1; level <= tiers; level++) {
    const theta = Math.PI / 2 * level / tiers;
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2;
      points.push([Math.cos(a) * rx * Math.sin(theta), height * Math.cos(theta), Math.sin(a) * rz * Math.sin(theta)]);
      const current = 1 + (level - 1) * sides + i;
      const next = 1 + (level - 1) * sides + (i + 1) % sides;
      if (level === 1) indices.push(0, next, current);
      else indices.push(current - sides, next - sides, next, current - sides, next, current);
    }
  }
  return surface(points, indices);
}

/** Flat highlights and scoring follow the baked surface and carry their own colour. */
function ribbon(points: Point[], width: number) {
  const vertices: Point[] = [];
  const indices: number[] = [];
  points.forEach(([x, y, z], i) => {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(i + 1, points.length - 1)];
    const dx = next[0] - prev[0], dz = next[2] - prev[2];
    const scale = width / (Math.hypot(dx, dz) || 1);
    vertices.push([x - dz * scale, y, z + dx * scale], [x + dz * scale, y, z - dx * scale]);
    const k = i * 2;
    if (i) indices.push(k - 2, k, k - 1, k, k + 1, k - 1);
  });
  return surface(vertices, indices);
}

export type PastryDetail = "case" | "serving" | "rich";

export function pastryParts(id: string, detail: PastryDetail, sugar = "#f5dfae"): CafePart[] {
  const compact = detail === "case", rich = detail === "rich";
  const parts: CafePart[] = [];
  const add = (geo: THREE.BufferGeometry, color: string) => parts.push([geo, color]);
  if (id === "croissant") {
    for (let i = -2; i <= 2; i++) {
      const tip = Math.abs(i), yaw = i * 0.43;
      const x = i * 0.055, z = i * i * 0.017;
      const rx = 0.061 - tip * 0.012, rz = 0.088 - tip * 0.022, h = 0.096 - tip * 0.029;
      add(dome(rx, rz, h * 0.89, compact ? 4 : 7, compact ? 1 : 2).rotateY(yaw).translate(x, 0, z), "#ae582e");
      add(dome(rx * 0.92, rz * 0.92, h, compact ? 4 : 8, compact ? 1 : 2).rotateY(yaw).translate(x, 0.006, z),
        ["#eaa15a", "#f2ac5c", "#ffc376"][2 - tip]);
      if (!compact || i === 0) add(ribbon([[-rx * 0.46, h * 0.92, -0.007], [0, h + 0.007, -0.01],
        [rx * 0.35, h * 0.96, -0.009]], 0.004).rotateY(yaw).translate(x, 0.006, z), "#ffd595");
    }
  } else if (id === "blueberry_muffin") {
    const points: Point[] = [], indices: number[] = [];
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, fold = i % 2 ? 0.83 : 1;
      points.push([Math.cos(a) * 0.077 * fold, 0, Math.sin(a) * 0.077 * fold],
        [Math.cos(a) * 0.103 * fold, 0.081, Math.sin(a) * 0.103 * fold]);
      const a0 = i * 2, b = (i + 1) % 16 * 2;
      indices.push(a0, a0 + 1, b, a0 + 1, b + 1, b);
    }
    add(surface(points, indices), "#a75449");
    add(dome(0.117, 0.111, 0.082, compact ? 7 : rich ? 12 : 9, compact ? 1 : 3).translate(0, 0.081, 0), "#dd914b");
    for (const [x, y, z] of [[0.052, 0.134, 0.036], [-0.031, 0.151, 0.017], [0.014, 0.143, -0.047]]) {
      add(dome(0.019, 0.017, 0.015, compact ? 3 : 6, 1).translate(x, y, z), "#55406d");
    }
  } else if (id === "cinnamon_roll") {
    const sides = compact ? 7 : 12;
    add(new THREE.CylinderGeometry(0.109, 0.094, 0.06, sides, 1, true).translate(0, 0.03, 0), "#bf783c");
    add(dome(0.109, 0.109, 0.013, sides, 1).translate(0, 0.06, 0), "#e7a05b");
    const steps = compact ? 12 : rich ? 24 : 18;
    const spiral = Array.from({ length: steps + 1 }, (_, i): Point => {
      const angle = i / steps * 4 * Math.PI, r = 0.012 + i / steps * 0.081;
      return [Math.cos(angle) * r, 0.075 - 0.10 * r, Math.sin(angle) * r];
    });
    add(ribbon(spiral, 0.009), "#7d3d24");
    add(ribbon([[-0.066, 0.077, 0.019], [-0.025, 0.081, 0.047], [0.031, 0.077, 0.023], [0.072, 0.074, 0.038]], 0.005), "#fff0cb");
  } else if (id === "donut") {
    const sides = compact ? 6 : rich ? 16 : 12;
    const ring = (cap: boolean) => {
      const points: Point[] = [], indices: number[] = [];
      const rows = compact || cap ? 2 : 4;
      for (let i = 0; i <= sides; i++) {
        const a = i / sides * Math.PI * 2;
        for (let j = 0; j <= rows; j++) {
          const b = cap ? 0.13 + 0.20 * Math.cos(i * 2.1) + j * 1.35
            : compact ? Math.PI + j / rows * Math.PI : j / rows * Math.PI * 2;
          const r = 0.075 + (cap ? 0.043 : 0.04) * Math.cos(b);
          points.push([Math.cos(a) * r, 0.039 + (cap ? 0.045 : 0.040) * Math.sin(b), Math.sin(a) * r]);
          if (i && j) {
            const n = i * (rows + 1) + j, prev = n - rows - 1;
            indices.push(prev - 1, prev, n, prev - 1, n, n - 1);
          }
        }
      }
      return surface(points, indices);
    };
    add(ring(false), "#cd8040");
    add(ring(true), "#e68fa9");
    const colors = ["#fff1bd", "#71a791", "#f8d886"];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3 + 0.27;
      const sprinkle = compact ? new THREE.PlaneGeometry(0.025, 0.008).rotateX(-Math.PI / 2)
        : new THREE.BoxGeometry(0.027, 0.009, 0.009);
      add(sprinkle.rotateY(a + i * 0.4).translate(Math.cos(a) * 0.074, 0.085, Math.sin(a) * 0.074), colors[i % 3]);
    }
  } else if (id === "concha") {
    const sides = compact ? 9 : rich ? 14 : 12;
    add(dome(0.122, 0.116, 0.067, sides, 3), "#d79048");
    add(dome(0.113, 0.107, 0.083, sides, 3).translate(0, 0.035, 0), sugar);
    const groove = new THREE.Color(sugar).lerp(new THREE.Color("#a16548"), sugar === "#7a4a2a" ? 0.68 : 0.52);
    const segments = compact ? 5 : 7;
    for (let i = -2; i <= 2; i++) {
      const line = Array.from({ length: segments + 1 }, (_, j): Point => {
        const t = j / segments * 2 - 1, z = t * (0.096 - Math.abs(i) * 0.007);
        const x = i * 0.029 + 0.023 * t * t - 0.01;
        const height = 0.035 + 0.083 * Math.sqrt(Math.max(0, 1 - (x / 0.113) ** 2 - (z / 0.107) ** 2));
        return [x, height + 0.0015, z];
      });
      parts.push([ribbon(line, compact ? 0.004 : 0.005), groove]);
    }
  } else if (id === "churros") {
    for (const side of [-1, 1]) {
      const points: Point[] = [], indices: number[] = [];
      for (let i = 0; i < 12; i++) {
        const angle = i / 12 * Math.PI * 2, radius = i % 2 ? 0.015 : 0.026;
        const y = 0.027 + Math.cos(angle) * radius, z = side * 0.038 + Math.sin(angle) * radius;
        points.push([-0.098, y, z], [0.098, y, z + 0.028]);
        const start = i * 2, end = (i + 1) % 12 * 2;
        indices.push(start, end, start + 1, start + 1, end, end + 1);
      }
      add(surface(points, indices), side > 0 ? "#e1a35c" : "#cc8849");
    }
  } else {
    const sides = compact ? 6 : 10;
    add(dome(0.116, 0.111, 0.038, sides, compact ? 1 : 2), "#cf9253");
    for (const [x, z] of [[-0.05, 0.05], [0.042, 0.058], [-0.023, -0.046], [0.064, -0.032]]) {
      add(dome(0.019, 0.017, 0.012, compact ? 3 : 5, 1).translate(x, 0.027, z), "#70422d");
    }
  }
  return parts;
}

export function placePastry(parts: CafePart[], x: number, y: number, z: number, scale: number, yaw = 0) {
  for (const [geometry] of parts) geometry.scale(scale, scale, scale).rotateY(yaw).translate(x, y, z);
  return parts;
}

export function cafeBatch(parts: CafePart[], name: string, roughness = 0.86) {
  const mesh = new THREE.Mesh(colourMerge(parts), new THREE.MeshStandardMaterial({ vertexColors: true, roughness }));
  mesh.name = name;
  for (const [geometry] of parts) geometry.dispose();
  return mesh;
}

const TRAY_HEIGHT = 0.0435;

export function pastryTray(width: number, depth: number, color: string, trim: string): CafePart[] {
  // The inset and rim meet along their edges on the same top surface.
  const halfW = width / 2, halfD = depth / 2, rim = 0.0125;
  const outline = new THREE.Shape();
  outline.moveTo(-halfW, -halfD).lineTo(halfW, -halfD).lineTo(halfW, halfD).lineTo(-halfW, halfD).closePath();
  const hole = new THREE.Path();
  hole.moveTo(-halfW + rim, -halfD + rim).lineTo(-halfW + rim, halfD - rim)
    .lineTo(halfW - rim, halfD - rim).lineTo(halfW - rim, -halfD + rim).closePath();
  outline.holes.push(hole);
  const sides = boxGeo(width, TRAY_HEIGHT, depth, 0, TRAY_HEIGHT / 2, 0);
  const indices = sides.index!.array;
  sides.setIndex([...indices.slice(0, 12), ...indices.slice(24)]); // The counter covers the bottom face.
  return [
    [sides, trim],
    [new THREE.ShapeGeometry(outline).rotateX(-Math.PI / 2).translate(0, TRAY_HEIGHT, 0), trim],
    [new THREE.PlaneGeometry(width - 2 * rim, depth - 2 * rim).rotateX(-Math.PI / 2).translate(0, TRAY_HEIGHT, 0), color],
  ];
}

export function pastryGlass(width: number, depth: number, height: number) {
  const wallHeight = height - TRAY_HEIGHT, wallY = TRAY_HEIGHT + wallHeight / 2;
  const parts: CafePart[] = [
    [new THREE.PlaneGeometry(width, wallHeight).translate(0, wallY, depth / 2), "#d6f2eb"],
    [new THREE.PlaneGeometry(width, wallHeight).translate(0, wallY, -depth / 2), "#d6f2eb"],
    [new THREE.PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(0, height, 0), "#daf6ee"],
    ...[-1, 1].map((side): CafePart => [new THREE.PlaneGeometry(depth, wallHeight).rotateY(Math.PI / 2)
      .translate(side * width / 2, wallY, 0), "#bde3df"]),
  ];
  const glass = cafeBatch(parts, "barista-case-glass");
  glass.material.setValues({ transparent: true, opacity: 0.14, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
  return glass;
}
