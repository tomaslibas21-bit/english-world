import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { boardId, FACE_SIZES, type BoardFace } from "../kit/boardFaces";
import { colourMerge } from "../world/util";
import { laneOffset, point, ribbon } from "./track";
import type { Prompt } from "./words";

export const LANE_PAINT = ["#f2a83e", "#38b9aa", "#a39bdd"];
const IRON = "#364955";
const BANNER_Y = 4.82;
const FRAME_WIDTH = 3.99, FRAME_HEIGHT = 2.6;
const FACE_Z = FACE_SIZES.road[2];
type Part = [THREE.BufferGeometry, string];

function plate(width: number, height: number, depth: number, cut: number) {
  const x = width / 2, y = height / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-x + cut, -y);
  for (const [px, py] of [[x - cut, -y], [x, -y + cut], [x, y - cut], [x - cut, y],
    [-x + cut, y], [-x, y - cut], [-x, -y + cut]]) outline.lineTo(px, py);
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false });
}

function makeTick(material: THREE.Material) {
  const parts: Part[] = [];
  const stroke = (length: number, thickness: number, angle: number, x: number, y: number, color: string) =>
    parts.push([new THREE.BoxGeometry(length, thickness, 0.06).rotateZ(angle).translate(x, y, 0), color]);
  stroke(0.59, 0.21, -Math.PI / 4, -0.35, -0.04, "#125c54");
  stroke(1.12, 0.21, Math.PI / 4, 0.17, 0.14, "#125c54");
  for (const side of [-1, 1]) {
    stroke(0.28, 0.10, side * 0.58, side * 1.18, 0.32, "#348e79");
    stroke(0.20, 0.10, -side * 0.3, side * 1.30, -0.14, "#348e79");
  }
  return new THREE.Mesh(colourMerge(parts), material);
}

function gateStructure(distance: number, origin = point(distance)) {
  const parts: Part[] = [];
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, tilt = 0) =>
    parts.push([new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), color]);

  for (let lane = 0; lane < 3; lane++) {
    const x = laneOffset(lane), paint = LANE_PAINT[lane];
    for (const side of [-1, 1]) {
      const edge = x + side * 1.80;
      block(0.24, 4.62, 0.45, edge, 2.31, 0, paint);
      block(0.38, 0.53, 0.62, edge, 0.265, 0, IRON);
      block(0.27, 0.18, 0.48, edge, 0.63, 0, "#fff0ce");
      block(0.21, 1.08, 0.32, edge - side * 0.30, 3.12, 0, paint, side * 0.66);
      // Twin approach stripes follow the actual road crown, including on hills and bends.
      for (const [start, length] of [[-10, 0.8], [-8, 1.5], [-5.4, 5.5]]) {
        const strip = ribbon(distance + start, length, edge - 0.10, edge + 0.10, 0.060, 3);
        parts.push([strip.translate(-origin.x, -origin.y, -origin.z), paint]);
      }
    }
    parts.push([plate(FRAME_WIDTH, FRAME_HEIGHT, 0.42, 0.18).translate(x, BANNER_Y, -0.21), paint]);
    block(0.44, 0.44, 0.27, x, BANNER_Y - FRAME_HEIGHT / 2, 0, paint, Math.PI / 4);
  }
  return colourMerge(parts);
}

function gatePanel() {
  return colourMerge([
    [plate(3.91, 2.48, 0.18, 0.15).translate(0, 0, 0.20), IRON],
    [plate(3.88, 2.36, 0.08, 0.12).translate(0, 0, 0.38), "#fff2d5"],
  ]);
}

export function makeGateSilhouette(distance: number) {
  const origin = point(distance);
  const frame = gateStructure(distance, origin).translate(origin.x, origin.y, origin.z);
  const panel = gatePanel();
  const panels = [0, 1, 2].map((lane) => panel.clone().translate(origin.x + laneOffset(lane), origin.y + BANNER_Y, origin.z));
  const geometry = mergeGeometries([frame, ...panels], false)!;
  [frame, panel, ...panels].forEach((part) => part.dispose());
  return geometry;
}

export const gateSilhouetteTop = (distance: number) => point(distance, FRAME_WIDTH / 2 - 0.18, BANNER_Y + FRAME_HEIGHT / 2).add(new THREE.Vector3(0, 0, 0.21));

export class Gate {
  readonly mesh: THREE.Mesh;
  frame: readonly THREE.Vector3[] = [];
  private boards: THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>;
  readonly id = boardId();
  private faceWorld: BoardFace[] = [0, 1, 2].map((lane) => ({ lane, world: new THREE.Matrix4(), opacity: 1 }));
  private visibleFaces: BoardFace[] = [];
  private pass?: { lane: number; correct: boolean; age: number; stamp?: THREE.Mesh; material: THREE.Material };
  private boardPose = new THREE.Object3D();

  constructor(public distance: number, public prompt: Prompt, material: THREE.Material) {
    const origin = point(distance);
    this.mesh = new THREE.Mesh(gateStructure(distance, origin), material);
    this.mesh.position.copy(origin);
    this.boards = new THREE.InstancedMesh(gatePanel(), material, 3);
    for (let lane = 0; lane < 3; lane++) {
      this.boardPose.position.set(laneOffset(lane), BANNER_Y, 0);
      this.boardPose.updateMatrix();
      this.boards.setMatrixAt(lane, this.boardPose.matrix);
      this.boards.setColorAt(lane, new THREE.Color(0xffffff));
    }
    this.mesh.add(this.boards);
    this.placeFrame(origin);
  }

  place(distance: number, prompt: Prompt) {
    const origin = point(distance);
    this.distance = distance;
    this.prompt = prompt;
    this.mesh.geometry.dispose();
    this.mesh.geometry = gateStructure(distance, origin);
    this.mesh.position.copy(origin);
    this.placeFrame(origin);
  }

  private placeFrame(origin: THREE.Vector3) {
    this.frame = [-4 - FRAME_WIDTH / 2, 4 + FRAME_WIDTH / 2].flatMap((x) => [-FRAME_HEIGHT / 2, FRAME_HEIGHT / 2].map((dy) =>
      new THREE.Vector3(x, BANNER_Y + dy, FACE_Z).add(origin)));
  }

  get crossed() { return !!this.pass; }

  cross(lane: number, correct: boolean) {
    const material = this.boards.material.clone();
    material.transparent = true;
    this.mesh.material = this.boards.material = material;
    const stamp = correct ? makeTick(material) : undefined;
    if (stamp) this.mesh.add(stamp);
    this.pass = { lane, correct, stamp, material, age: 0 };
    this.boards.setColorAt(lane, new THREE.Color(correct ? "#adffdb" : "#caa58c"));
    this.boards.instanceColor!.needsUpdate = true;
    this.animatePass(0, this.distance);
  }

  animatePass(dt: number, carDistance: number) {
    if (!this.pass) return false;
    const { lane, correct, stamp, material } = this.pass;
    const t = Math.min(1, (this.pass.age += dt) / 0.85);
    const kick = Math.sin(Math.PI * Math.min(1, t * 2.4));
    const age = this.pass.age;
    const tilt = age <= 0.16 ? Math.sin(age / 0.16 * Math.PI / 2)
      : (1 - THREE.MathUtils.smoothstep(age, 0.16, 0.62)) ** 2;
    this.boardPose.position.set(laneOffset(lane), BANNER_Y + (correct ? 0.34 : -0.13) * kick, 0.18 * kick);
    this.boardPose.rotation.z = correct ? 0 : THREE.MathUtils.degToRad(5) * tilt;
    this.boardPose.scale.setScalar(1 + (correct ? 0.09 : -0.04) * kick);
    this.boardPose.updateMatrix();
    this.boards.setMatrixAt(lane, this.boardPose.matrix);
    this.boards.instanceMatrix.needsUpdate = true;
    if (stamp) {
      stamp.position.set(0, 0, FACE_Z + 0.05).applyMatrix4(this.boardPose.matrix);
      stamp.scale.setScalar(1.15 * this.boardPose.scale.x * (1 + kick * 0.18));
    }
    // Clear the immediate foreground before the chase camera reaches the plane of the signs.
    material.opacity = 1 - Math.max(THREE.MathUtils.smoothstep(t, 0.55, 1),
      THREE.MathUtils.smoothstep(carDistance - this.distance, 4, 10));
    return material.opacity > 0;
  }

  faces(): BoardFace[] {
    const faces = this.visibleFaces;
    faces.length = 0;
    for (const face of this.faceWorld) {
      const { world, lane } = face;
      const chosen = lane === this.pass?.lane;
      if (chosen && this.pass?.correct) continue;
      this.boards.getMatrixAt(lane, world);
      world.premultiply(this.boards.matrixWorld);
      face.opacity = (this.pass?.material.opacity ?? 1) * (chosen ? 0.88 : 1);
      faces.push(face);
    }
    return faces;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.boards.geometry.dispose();
    this.boards.dispose();
    this.pass?.stamp?.geometry.dispose();
    this.pass?.material.dispose();
  }
}
