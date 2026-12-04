import { BoxGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, type BufferGeometry } from "three";
import { OcclusionField } from "../occlusion";
import { COVE_APPROACH, RING_GABLE, RING_STAIRS, RING_STONES, type CoveDoor } from "./slateCovePlan";
import { boxGeo, colourMerge, textTexture } from "./util";

function coveSilhouette() {
  const { x, z, w, d } = RING_GABLE;
  const { rise } = RING_STAIRS;
  const parts: [BufferGeometry, string][] = [
    [boxGeo(w, rise + 0.72, d, x, (rise + 0.72) / 2, z), "#43525c"],
    [boxGeo(2.55, 1.25, d, x, rise + 1.85, z), "#43525c"],
    ...RING_STONES.map((stone): [BufferGeometry, string] =>
      [boxGeo(stone.w, stone.h, stone.d, stone.x, stone.h / 2, stone.z, stone.rot), "#56636c"]),
  ];
  const mesh = new Mesh(colourMerge(parts), new MeshLambertMaterial({ vertexColors: true }));
  parts.forEach(([geometry]) => geometry.dispose());
  mesh.name = "slate-cove-silhouette";
  return mesh;
}

function coveTrailSign() {
  const sign = new Group();
  sign.name = "slate-cove-footpath-sign";
  sign.position.set(-108.5, 0, -61.5);
  sign.rotation.y = Math.PI / 2;
  const face = new Mesh(new PlaneGeometry(3.2, 1.44), new MeshBasicMaterial({
    map: textTexture("Old Stone Ring\nLookout & Cave · On Foot", { bg: "#72563d", fg: "#fff7dc", border: "#fff7dc", w: 512, h: 230, lines: 2 }),
    side: DoubleSide,
  }));
  face.position.y = 1.94;
  const post = new Mesh(new BoxGeometry(0.13, 1.36, 0.13), new MeshLambertMaterial({ color: "#574637" }));
  post.position.y = 0.68;
  sign.add(face, post);
  return { sign, face, post };
}

export class SlateCoveArt {
  private mesh?: ReturnType<typeof import("./slateCove").buildSlateCove>;
  private silhouette?: ReturnType<typeof coveSilhouette>;
  private trail?: ReturnType<typeof coveTrailSign>;
  private loading?: Promise<void>;
  private disposed = false;
  private retryAt = 0;
  private code?: typeof import("./slateCove");
  field?: OcclusionField;

  get ready() { return !!this.mesh; }
  cameraField(x: number, z: number) {
    return x < -89 && z > -95 && z < -17 ? this.field : undefined;
  }

  load(parent: Group) {
    if (this.disposed || this.mesh || this.loading || performance.now() < this.retryAt) return;
    this.loading = import("./slateCove").then((code) => {
      if (this.disposed) return;
      this.code = code;
      const mesh = code.buildSlateCove();
      mesh.visible = false;
      this.field = OcclusionField.fromObject(mesh, { minX: -160, maxX: -106, minZ: -74, maxZ: -34 });
      this.mesh = mesh;
      parent.add(mesh);
    }).catch(() => { this.retryAt = performance.now() + 2500; }).finally(() => { this.loading = undefined; });
  }

  update(town: Group, outdoors: boolean, x: number, z: number, load = true) {
    if (this.disposed) return;
    if (outdoors && !this.silhouette) {
      this.silhouette = coveSilhouette();
      this.trail = coveTrailSign();
      town.add(this.silhouette, this.trail.sign);
    }
    const distance = Math.hypot(x - COVE_APPROACH.x, z - COVE_APPROACH.z);
    if (load && outdoors && distance < 58) this.load(town);
    const detailed = outdoors && !!this.mesh && distance < 48;
    if (this.mesh) this.mesh.visible = detailed;
    if (this.silhouette) this.silhouette.visible = outdoors && !detailed;
    if (this.trail) this.trail.sign.visible = outdoors;
  }

  prompt(door: CoveDoor) {
    return this.code?.COVE_PROMPTS[door];
  }

  dispose() {
    this.disposed = true;
    this.mesh?.removeFromParent();
    this.mesh?.geometry.dispose();
    this.mesh?.material.dispose();
    this.silhouette?.removeFromParent();
    this.silhouette?.geometry.dispose();
    this.silhouette?.material.dispose();
    if (this.trail) {
      this.trail.sign.removeFromParent();
      this.trail.face.material.map?.dispose();
      this.trail.face.material.dispose();
      this.trail.face.geometry.dispose();
      this.trail.post.material.dispose();
      this.trail.post.geometry.dispose();
    }
    this.mesh = undefined;
    this.field = undefined;
  }
}
