import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROADS } from "../world/layout";

const SPEED = 5.2;

function makeTruck() {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (part: THREE.BufferGeometry, hex: string) => {
    const g = part.index ? part.toNonIndexed() : part;
    if (g !== part) part.dispose();
    const color = new THREE.Color(hex);
    const rgb = new Float32Array(g.getAttribute("position").count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    g.setAttribute("color", new THREE.BufferAttribute(rgb, 3));
    parts.push(g);
  };
  const box = (color: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
    paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), color);
  const steel = "#a7a5a0", cream = "#ffe5ad", blue = "#276e73", dark = "#25363e";
  box(blue, 1.63, 0.52, 3.65, 0, 0.64, 0);
  box(cream, 1.56, 0.28, 1.36, 0, 0.96, 1.08);
  box(dark, 1.36, 0.6, 1.19, 0, 1.27, 0.37);
  box(cream, 1.5, 0.12, 1.27, 0, 1.59, 0.37);
  box("#735341", 1.28, 0.10, 1.4, 0, 0.91, -0.98);
  for (const side of [-1, 1]) {
    box(cream, 0.09, 0.57, 1.18, side * 0.65, 1.25, 0.37);
    box(blue, 0.12, 0.24, 1.53, side * 0.74, 1.0, -1.0);
    box("#fff0b9", 0.28, 0.17, 0.06, side * 0.57, 0.91, 1.77);
    box("#a7352c", 0.21, 0.15, 0.06, side * 0.62, 0.88, -1.83);
    for (const z of [-1.15, 1.1]) {
      paint(new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10).rotateZ(Math.PI / 2).translate(side * 0.76, 0.36, z), dark);
      paint(new THREE.CylinderGeometry(0.18, 0.18, 0.275, 8).rotateZ(Math.PI / 2).translate(side * 0.76, 0.36, z), steel);
    }
  }
  box(blue, 1.53, 0.23, 0.12, 0, 1.0, -1.78);
  box(steel, 1.68, 0.15, 0.15, 0, 0.44, 1.83);
  box(steel, 1.68, 0.13, 0.15, 0, 0.44, -1.84);
  box(dark, 0.16, 0.21, 0.16, 0, 1.72, 0.44);
  // A flared roof loudspeaker facing down the street.
  paint(new THREE.CylinderGeometry(0.31, 0.11, 0.61, 10).rotateX(Math.PI / 2).translate(0, 1.91, 0.50), steel);
  paint(new THREE.CircleGeometry(0.26, 10).translate(0, 1.91, 0.808), dark);

  const geometry = mergeGeometries(parts)!;
  parts.forEach((part) => part.dispose());
  const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.name = "ad:perifoneo-truck";
  mesh.visible = false;
  return mesh;
}

/** One lane of the four existing streets. Trim each corner and turn within the junction. */
export function perifoneoRoute() {
  const [main, oak, center, west] = ["Main Street", "Oak Avenue", "Center Street", "West Street"]
    .map((name) => ROADS.find((road) => road.name === name)!);
  // Keep clear of the coaches at Oak's east curb and the central lanes used by through traffic.
  const lane = 2.1;
  const points = [[west.x1 - lane, oak.z1 + 2.9], [center.x1 + lane, oak.z1 + 2.9],
    [center.x1 + lane, main.z1 - 3.4], [west.x1 - lane, main.z1 - 3.4]]
    .map(([x, z]) => new THREE.Vector3(x, 0.03, z));
  const route = new THREE.CurvePath<THREE.Vector3>();
  const corners = points.map((p, i) => ({
    p, before: p.clone().lerp(points[(i + 3) % 4], 4 / p.distanceTo(points[(i + 3) % 4])),
    after: p.clone().lerp(points[(i + 1) % 4], 4 / p.distanceTo(points[(i + 1) % 4])),
  }));
  corners.forEach(({ before, p, after }, i) => {
    route.add(new THREE.QuadraticBezierCurve3(before, p, after));
    route.add(new THREE.LineCurve3(after, corners[(i + 1) % 4].before));
  });
  return route;
}

export class PerifoneoTruck {
  readonly mesh = makeTruck();
  private readonly route = perifoneoRoute();
  private readonly ahead = new THREE.Vector3();
  private next: number;
  private started?: number;
  private entry = 0;

  constructor(private random = Math.random) {
    this.next = 180 + random() * 60;
  }

  due(time: number) { return this.started === undefined && time >= this.next; }

  start(time: number, near?: THREE.Vector3) {
    this.entry = 0;
    if (near) {
      let closest = Infinity;
      for (let i = 0; i < 160; i++) {
        const p = this.route.getPoint(i / 160, this.ahead)!;
        const distance = p.distanceToSquared(near);
        if (distance < closest) { closest = distance; this.entry = (i + 143) % 160 / 160; }
      }
    }
    this.started = time;
    this.next = time + 480 + this.random() * 240;
  }

  update(time: number, allowed: boolean) {
    if (this.started === undefined || !allowed || (time - this.started) * SPEED >= this.route.getLength()) {
      this.mesh.visible = false;
      this.started = undefined;
      return false;
    }
    const t = ((time - this.started) * SPEED / this.route.getLength() + this.entry) % 1;
    this.route.getPoint(t, this.mesh.position);
    this.route.getPoint((t + 0.0002) % 1, this.ahead);
    this.mesh.rotation.y = Math.atan2(this.ahead.x - this.mesh.position.x, this.ahead.z - this.mesh.position.z);
    this.mesh.visible = true;
    return true;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
