import * as THREE from "three";
import type { TaxiSubject } from "../camera";
import { BUILDINGS } from "../world/layout";
import { THEME } from "../world/theme";

const terminal = BUILDINGS.find(({ id }) => id === "terminal")!;
const standFront = terminal.x - terminal.w / 2 - 8;
const box = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) =>
  new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
// The thatch and fringe extend half a metre beyond the slab.
const overhang = THEME.airportOut ? 0.58 : 0;
const roof = box(standFront - overhang, 4.95, terminal.z - 10 - overhang,
  standFront + 8 + overhang, THEME.airportOut ? 6.15 : 5.6, terminal.z + 10 + overhang);
const foreground = [-9, -3, 3, 9].map((z) =>
  box(standFront + 0.35, 0, terminal.z + z - 0.15, standFront + 0.65, 5.4, terminal.z + z + 0.15));
foreground.push(box(102.95, 4.42, 0.95, 121.05, 5.3, 10.05));
for (const x of [104, 110, 116]) foreground.push(box(x - 0.18, 0, 2.82, x + 0.18, 4.6, 3.18));

function projectedBounds(camera: THREE.PerspectiveCamera, points: THREE.Vector3[]) {
  const rect = new THREE.Box2();
  let near = Infinity, far = -Infinity;
  for (const point of points) {
    point.applyMatrix4(camera.matrixWorldInverse);
    const depth = -point.z;
    near = Math.min(near, depth);
    far = Math.max(far, depth);
    point.z = Math.min(-camera.near, point.z);
    point.applyMatrix4(camera.projectionMatrix);
    rect.expandByPoint(new THREE.Vector2(point.x, point.y));
  }
  return { rect, near, far };
}

/** Reject foreground posts inside the cab or the road in projection, even when the four rays pass. */
export function clearTaxiPickup(camera: THREE.PerspectiveCamera, { position, heading, length, width, height }: TaxiSubject) {
  const view = new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  if (roof.distanceToPoint(camera.position) < 4 && new THREE.Frustum().setFromProjectionMatrix(view).intersectsBox(roof)) return false;
  const yaw = heading(), fx = Math.sin(yaw), fz = Math.cos(yaw);
  const corners = (starts: number[], sides: number[], heights: number[]) => starts.flatMap((along) =>
    sides.flatMap((side) => heights.map((up) => new THREE.Vector3(
      position.x + along * fx + side * fz, position.y + up, position.z + along * fz - side * fx))));
  const cab = projectedBounds(camera, corners([-length / 2, length / 2], [-width / 2, width / 2], [0, height]));
  const lane = projectedBounds(camera, corners([length / 2, 18], [-1.25, 1.25], [0.12]));
  return foreground.every(({ min, max }) => {
    const points = [min.x, max.x].flatMap((x) => [min.y, max.y].flatMap((y) =>
      [min.z, max.z].map((z) => new THREE.Vector3(x, y, z))));
    const obstruction = projectedBounds(camera, points);
    return obstruction.far <= camera.near || [cab, lane].every(({ rect, far }) =>
      obstruction.near >= far || !obstruction.rect.intersectsBox(rect));
  });
}

/** Test the real roof and posts as well as the town's opaque scenery. */
export function taxiSightline(town: THREE.Object3D, parkedCars: THREE.Object3D, ignore?: THREE.Object3D) {
  const scenery: THREE.Mesh[] = [];
  const ray = new THREE.Raycaster();
  const hits: THREE.Intersection[] = [];
  const clear = (from: THREE.Vector3, to: THREE.Vector3) => {
    if (!scenery.length) {
      town.traverse((object) => {
        const mesh = object as THREE.Mesh;
        if (!mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh || Array.isArray(mesh.material)
          || !mesh.material.visible || (mesh.material.transparent && mesh.material.opacity < 0.6)) return;
        for (let parent: THREE.Object3D | null = mesh; parent && parent !== town; parent = parent.parent) {
          if (parent === parkedCars || parent === ignore || parent.userData.boat || parent.userData.gull
            || parent.userData.v !== undefined) return;
        }
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        scenery.push(mesh);
      });
    }
    ray.ray.origin.copy(from);
    ray.ray.direction.subVectors(to, from);
    ray.far = ray.ray.direction.length();
    ray.ray.direction.divideScalar(ray.far);
    hits.length = 0;
    ray.intersectObjects(scenery, false, hits);
    return hits.length === 0;
  };
  return Object.assign(clear, { clearPickup: clearTaxiPickup });
}
