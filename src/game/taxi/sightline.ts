import * as THREE from "three";

/** Test the real roof and posts as well as the town's opaque scenery. */
export function taxiSightline(town: THREE.Object3D, parkedCars: THREE.Object3D, ignore?: THREE.Object3D) {
  const scenery: THREE.Mesh[] = [];
  const ray = new THREE.Raycaster();
  const hits: THREE.Intersection[] = [];
  return (from: THREE.Vector3, to: THREE.Vector3) => {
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
}
