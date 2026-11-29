import * as THREE from "three";
import type { AdBoard } from "./board";

function screenPoint(camera: THREE.PerspectiveCamera, p: THREE.Vector3, width: number, height: number) {
  const q = p.clone().project(camera);
  return { x: (q.x + 1) * width / 2, y: (1 - q.y) * height / 2, depth: q.z };
}

/** Frame both ends of the tow at the beach audit's fixed viewing distance. */
export function frameAdTow(camera: THREE.PerspectiveCamera, width: number, height: number, banner: THREE.Mesh, craft: THREE.Mesh) {
  const corners = [banner, craft].flatMap((mesh) => {
    mesh.updateWorldMatrix(true, false);
    mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    return [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) =>
      [min.z, max.z].map((z) => mesh.localToWorld(new THREE.Vector3(x, y, z)))));
  });
  function project() {
    const points = corners.map((point) => screenPoint(camera, point, width, height));
    return {
      left: Math.min(...points.map((p) => p.x)), right: Math.max(...points.map((p) => p.x)),
      top: Math.min(...points.map((p) => p.y)), bottom: Math.max(...points.map((p) => p.y)),
      inDepth: points.every((p) => Math.abs(p.depth) <= 1),
    };
  }
  const margin = 14;
  camera.clearViewOffset();
  camera.lookAt(new THREE.Box3().setFromPoints(corners).getCenter(new THREE.Vector3()));
  camera.updateMatrixWorld(true);
  let bounds = project();
  const scale = Math.max(1, (bounds.right - bounds.left) / (width - 2 * margin), (bounds.bottom - bounds.top) / (height - 2 * margin));
  if (scale > 1) {
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * scale));
    camera.updateProjectionMatrix();
    bounds = project();
  }
  camera.setViewOffset(width, height, (bounds.left + bounds.right - width) / 2, (bounds.top + bounds.bottom - height) / 2, width, height);
  bounds = project();
  return { ...bounds, margin, inFrame: bounds.inDepth && bounds.left >= margin - 0.1 && bounds.right <= width - margin + 0.1
    && bounds.top >= margin - 0.1 && bounds.bottom <= height - margin + 0.1 };
}

function firstObstruction(ray: THREE.Raycaster, from: THREE.Vector3, to: THREE.Vector3, opaque: THREE.Mesh[]) {
  const direction = to.clone().sub(from);
  ray.far = direction.length() - 0.025;
  ray.set(from, direction.normalize());
  const hit = ray.intersectObjects(opaque, false)[0]?.object;
  return hit && (hit.name || hit.parent?.name || hit.type);
}

export function adHeadlineView(board: AdBoard, camera: THREE.PerspectiveCamera, width: number, height: number, opaque?: THREE.Mesh[]) {
  const project = (p: THREE.Vector3) => screenPoint(camera, p, width, height);
  const position = camera.position;
  board.mesh.updateMatrixWorld(true);
  const back = board.spot.kind === "plane" && board.mesh.worldToLocal(position.clone()).z < 0;
  const [w, h] = board.spot.size;
  const point = (u: number, v: number) => board.mesh.localToWorld(new THREE.Vector3(
    (u - 0.5) * w * (back ? -1 : 1), (0.5 - v) * h, back ? -0.04 : 0.04));
  const ray = opaque && new THREE.Raycaster();
  const lines = board.lines.map(({ role, text, left, right, top, bottom, baseline, cap: inkCap }) => {
    const corners = [point(left, top), point(right, top), point(left, bottom), point(right, bottom)].map(project);
    const blocked = new Set<string>();
    if (ray) {
      for (const x of [0.06, 0.28, 0.5, 0.72, 0.94]) for (const y of [0.25, 0.68]) {
        const ink = point(THREE.MathUtils.lerp(left, right, x), THREE.MathUtils.lerp(top, bottom, y));
        const name = firstObstruction(ray, position, ink, opaque!);
        if (name) blocked.add(name);
      }
    }
    const mid = (left + right) / 2;
    const cap = Math.abs(project(point(mid, baseline)).y - project(point(mid, baseline - inkCap)).y);
    const rect = { left: Math.min(...corners.map((p) => p.x)), right: Math.max(...corners.map((p) => p.x)),
      top: Math.min(...corners.map((p) => p.y)), bottom: Math.max(...corners.map((p) => p.y)) };
    return { role, text, ...rect, cap, blocked: [...blocked],
      inFrame: rect.left >= 0 && rect.right <= width && rect.top >= 0 && rect.bottom <= height
        && corners.every((p) => Math.abs(p.depth) <= 1) };
  });
  function minCap(role: (typeof lines)[number]["role"]) {
    const caps = lines.filter((line) => line.role === role).map((line) => line.cap);
    return caps.length ? Math.min(...caps) : null;
  }
  const corners = [point(0, 0), point(0, 1), point(1, 0), point(1, 1)].map(project);
  const face = { left: Math.min(...corners.map((p) => p.x)), right: Math.max(...corners.map((p) => p.x)),
    top: Math.min(...corners.map((p) => p.y)), bottom: Math.max(...corners.map((p) => p.y)) };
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

export function adAircraftView(craft: THREE.Mesh, camera: THREE.PerspectiveCamera, width: number, height: number, opaque: THREE.Mesh[]) {
  const ray = new THREE.Raycaster();
  // The cabin and both wings should be visible with the banner. The tow rope runs into the cloth.
  const points = [[0.42, 0.27, 0], [0.18, 0.37, -1.85], [0.18, 0.37, 1.85]];
  return points.map(([x, y, z]) => {
    const point = craft.localToWorld(new THREE.Vector3(x, y, z));
    const p = screenPoint(camera, point, width, height);
    return { ...p, blocked: firstObstruction(ray, camera.position, point, opaque),
      inFrame: p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height && Math.abs(p.depth) <= 1 };
  });
}
