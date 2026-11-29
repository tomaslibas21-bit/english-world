import * as THREE from "three";
import type { AdBoard } from "./board";

function screenPoint(camera: THREE.PerspectiveCamera, p: THREE.Vector3, width: number, height: number) {
  const q = p.clone().project(camera);
  return { x: (q.x + 1) * width / 2, y: (1 - q.y) * height / 2, depth: q.z };
}

function firstObstruction(ray: THREE.Raycaster, from: THREE.Vector3, to: THREE.Vector3, opaque: THREE.Mesh[]) {
  const direction = to.clone().sub(from);
  ray.far = direction.length() - 0.025;
  ray.set(from, direction.normalize());
  const hit = ray.intersectObjects(opaque, false)[0]?.object;
  return hit && (hit.name || hit.parent?.name || hit.type);
}

function screenArea(camera: THREE.PerspectiveCamera, width: number, height: number, points: THREE.Vector3[]) {
  const corners = points.map((p) => screenPoint(camera, p, width, height));
  const rect = { left: Math.min(...corners.map((p) => p.x)), right: Math.max(...corners.map((p) => p.x)),
    top: Math.min(...corners.map((p) => p.y)), bottom: Math.max(...corners.map((p) => p.y)) };
  return { ...rect, inDepth: corners.every((p) => Math.abs(p.depth) <= 1) };
}

export function adFaceRect(board: AdBoard, camera: THREE.PerspectiveCamera, width: number, height: number) {
  board.mesh.updateMatrixWorld(true);
  const [w, h] = board.spot.size;
  const corners = [-w / 2, w / 2].flatMap((x) => [-h / 2, h / 2].map((y) =>
    board.mesh.localToWorld(new THREE.Vector3(x, y, board.faceDepth))));
  return screenArea(camera, width, height, corners);
}

export function adHeadlineView(board: AdBoard, camera: THREE.PerspectiveCamera, width: number, height: number, opaque?: THREE.Mesh[]) {
  const project = (p: THREE.Vector3) => screenPoint(camera, p, width, height);
  const position = camera.position;
  board.mesh.updateMatrixWorld(true);
  const [w, h] = board.spot.size;
  const point = (u: number, v: number) => board.mesh.localToWorld(new THREE.Vector3(
    (u - 0.5) * w, (0.5 - v) * h, board.faceDepth + 0.002));
  const ray = opaque && new THREE.Raycaster();
  function area(left: number, right: number, top: number, bottom: number) {
    const rect = screenArea(camera, width, height, [point(left, top), point(right, top), point(left, bottom), point(right, bottom)]);
    return { ...rect, inFrame: rect.inDepth && rect.left >= 0 && rect.right <= width && rect.top >= 0 && rect.bottom <= height };
  }

  function obstructions(left: number, right: number, top: number, bottom: number, rows: number[]) {
    const blocked = new Set<string>();
    if (ray) {
      for (const x of [0.05, 0.2, 0.36, 0.5, 0.64, 0.8, 0.95]) for (const y of rows) {
        const ink = point(THREE.MathUtils.lerp(left, right, x), THREE.MathUtils.lerp(top, bottom, y));
        const name = firstObstruction(ray, position, ink, opaque!);
        if (name) blocked.add(name);
      }
    }
    return [...blocked];
  }

  const lines = board.lines.map(({ role, text, left, right, top, bottom, baseline, cap: inkCap }) => {
    const mid = (left + right) / 2;
    const cap = Math.abs(project(point(mid, baseline)).y - project(point(mid, baseline - inkCap)).y);
    return { role, text, ...area(left, right, top, bottom), cap, blocked: obstructions(left, right, top, bottom, [0.25, 0.68]) };
  });
  // Sample the illustration and signature as well as the headline. Painted bays also
  // need to stay clear at their edges, where a window can cover the rest of the letters.
  const face = { ...area(0, 1, 0, 1), blocked: obstructions(0, 1, 0, 1, [0.05, 0.25, 0.48, 0.67, 0.83, 0.95]) };
  function minCap(role: (typeof lines)[number]["role"]) {
    const caps = lines.filter((line) => line.role === role).map((line) => line.cap);
    return caps.length ? Math.min(...caps) : null;
  }
  return { face, lines, headlineCapPx: minCap("headline") ?? 0, headlineGlossCapPx: minCap("headlineGloss"),
    sublineCapPx: minCap("subline"), sublineGlossCapPx: minCap("sublineGloss"), screen: project(board.center) };
}

export function opaqueAdScenery(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  const meshes: THREE.Mesh[] = [];
  scene.updateMatrixWorld(true);
  scene.traverseVisible((object) => {
    if (object instanceof THREE.Mesh && !object.name.startsWith("ad:") && camera.layers.test(object.layers) &&
        !Array.isArray(object.material) && object.material.visible &&
        (!object.material.transparent || object.material.opacity >= 0.65)) meshes.push(object);
  });
  return meshes;
}

