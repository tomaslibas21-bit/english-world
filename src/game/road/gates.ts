import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { boardId, type BoardFace } from "../kit/boardFaces";
import { colourMerge } from "../world/util";
import { chevrons, laneOffset, point } from "./track";
import type { Prompt } from "./words";

export const LANE_PAINT = ["#f2a83e", "#38b9aa", "#a39bdd"];
const IRON = "#364955";
const BANNER_Y = 4.82;
const FRAME_WIDTH = 3.99, FRAME_HEIGHT = 2.6;
const CHEVRONS = 8, CHEVRON_VERTICES = 12;
const CHEVRON_PULSE_SECONDS = 0.30;
const BOARD_FADE_SECONDS = 0.15;
const ARCH_FADE_SECONDS = 0.175;
const CHEVRON_PAINT = ["#a6a09b", "#5a8b86", "#8c81a1"].map((paint) => new THREE.Color(paint));
const CHEVRON_LIGHT = LANE_PAINT.map((paint) => new THREE.Color(paint).lerp(new THREE.Color("#fff6dc"), 0.55));
const boardTint = new THREE.Color();
const pulseTint = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);
type Part = [THREE.BufferGeometry, THREE.ColorRepresentation];

function plate(width: number, height: number, depth: number, cut: number) {
  const x = width / 2, y = height / 2;
  const outline = new THREE.Shape();
  outline.moveTo(-x + cut, -y);
  for (const [px, py] of [[x - cut, -y], [x, -y + cut], [x, y - cut], [x - cut, y],
    [-x + cut, y], [-x, y - cut], [-x, -y + cut]]) outline.lineTo(px, py);
  outline.closePath();
  return new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false });
}

function gateStructure(distance: number, origin = point(distance), fadeArch = false) {
  // Keep the three lane strips first in the merged batch so a reward only uploads that lane's colours.
  const parts: Part[] = CHEVRON_PAINT.flatMap((paint, lane) => {
    const x = laneOffset(lane);
    return chevrons(distance - 29.5, x, CHEVRONS,
      (s, side) => point(s, x + (side - x) * 0.73, 0.06).sub(origin), paint, 3.85, 0.78, 0.75);
  });
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, color: string, tilt = 0) =>
    parts.push([new THREE.BoxGeometry(w, h, d).rotateZ(tilt).translate(x, y, z), color]);

  for (let lane = 0; lane < 3; lane++) {
    const x = laneOffset(lane), paint = LANE_PAINT[lane];
    for (const side of [-1, 1]) {
      const edge = x + side * 1.80;
      block(0.16, 4.62, 0.24, edge, 2.31, 0, paint);
      block(0.28, 0.53, 0.39, edge, 0.265, 0, IRON);
      block(0.20, 0.18, 0.27, edge, 0.63, 0, "#fff0ce");
      block(0.15, 0.97, 0.23, edge - side * 0.30, 3.12, 0, paint, side * 0.66);
    }
    block(3.72, 0.105, 0.15, x, 4.53, -0.04, "#55636a");
  }
  const geometry = colourMerge(parts);
  if (fadeArch) {
    const arch = new Float32Array(geometry.attributes.position.count);
    arch.fill(1, 3 * CHEVRONS * CHEVRON_VERTICES);
    geometry.setAttribute("archPart", new THREE.BufferAttribute(arch, 1));
  }
  return geometry;
}

function gatePanel(paint?: string) {
  const diamond = new THREE.BoxGeometry(0.38, 0.38, 0.21).rotateZ(Math.PI / 4).translate(0, -FRAME_HEIGHT / 2, 0.32);
  const panel = colourMerge([
    [plate(FRAME_WIDTH, FRAME_HEIGHT, 0.42, 0.18).translate(0, 0, -0.21), "#c1ad8c"],
    [plate(3.91, 2.48, 0.18, 0.15).translate(0, 0, 0.20), IRON],
    [plate(3.88, 2.36, 0.08, 0.12).translate(0, 0, 0.38), "#fff2d5"],
    [diamond, paint ?? "#ffffff"],
  ]);
  diamond.dispose();
  if (!paint) {
    const markers = new Float32Array(panel.attributes.position.count);
    markers.fill(1, markers.length - diamond.index!.count);
    panel.setAttribute("marker", new THREE.BufferAttribute(markers, 1));
    panel.setAttribute("markerPaint", new THREE.InstancedBufferAttribute(
      new Float32Array(LANE_PAINT.flatMap((color) => new THREE.Color(color).toArray())), 3));
  }
  return panel;
}

export function makeGateSilhouette(distance: number) {
  const origin = point(distance);
  const frame = gateStructure(distance, origin).translate(origin.x, origin.y, origin.z);
  const panels = LANE_PAINT.map((paint, lane) => gatePanel(paint).translate(origin.x + laneOffset(lane), origin.y + BANNER_Y, origin.z));
  const geometry = mergeGeometries([frame, ...panels], false)!;
  [frame, ...panels].forEach((part) => part.dispose());
  return geometry;
}

export const gateSilhouetteTop = (distance: number) => point(distance, FRAME_WIDTH / 2 - 0.18, BANNER_Y + FRAME_HEIGHT / 2).add(new THREE.Vector3(0, 0, 0.21));

export class Gate {
  readonly mesh: THREE.Mesh;
  private boards: THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>;
  readonly id = boardId();
  private faceWorld: BoardFace[] = [0, 1, 2].map((lane) => ({ lane, world: new THREE.Matrix4(), opacity: 1 }));
  private visibleFaces: BoardFace[] = [];
  private pass?: { lane: number; correct: boolean; age: number };
  private readonly faceMaterial: THREE.Material;
  private readonly archMaterial: THREE.Material;
  private readonly archFadeRange = { value: 21 * ARCH_FADE_SECONDS };
  private archPassed = false;
  private readonly eye = new THREE.Vector3();
  private boardPose = new THREE.Object3D();

  /** `bare`: another look draws the gate (real/desert/). Its shapes are made only if this one has to draw after all (`shape`). */
  constructor(public distance: number, public prompt: Prompt, material: THREE.Material, private bare = false) {
    const origin = point(distance);
    this.archMaterial = material.clone();
    this.archMaterial.transparent = true;
    this.archMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.archFadeRange = this.archFadeRange;
      shader.vertexShader = `attribute float archPart; varying float vArchDepth; varying float vArchPart;
${shader.vertexShader}`.replace("#include <project_vertex>", `#include <project_vertex>
 vArchDepth = -mvPosition.z; vArchPart = archPart;`);
      shader.fragmentShader = `uniform float archFadeRange; varying float vArchDepth; varying float vArchPart;
${shader.fragmentShader}`.replace("#include <opaque_fragment>", `
 diffuseColor.a *= mix(1.0, smoothstep(1.4, 1.4 + archFadeRange, vArchDepth), vArchPart);
 if (diffuseColor.a < 0.004) discard;
 #include <opaque_fragment>`);
    };
    this.mesh = new THREE.Mesh(bare ? new THREE.BufferGeometry() : gateStructure(distance, origin, true), this.archMaterial);
    this.mesh.position.copy(origin);
    this.faceMaterial = material.clone();
    this.faceMaterial.transparent = true;
    this.faceMaterial.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute float marker; attribute vec3 markerPaint;
${shader.vertexShader}`.replace(
        "#include <color_vertex>", `#include <color_vertex>
 vColor.rgb = mix(vColor.rgb, markerPaint, marker);`);
    };
    this.boards = new THREE.InstancedMesh(bare ? new THREE.BufferGeometry() : gatePanel(), this.faceMaterial, 3);
    this.boards.frustumCulled = false;
    for (let lane = 0; lane < 3; lane++) {
      this.boardPose.position.set(laneOffset(lane), BANNER_Y, 0);
      this.boardPose.updateMatrix();
      this.boards.setMatrixAt(lane, this.boardPose.matrix);
      this.boards.setColorAt(lane, new THREE.Color(0xffffff));
    }
    this.mesh.add(this.boards);
  }

  place(distance: number, prompt: Prompt) {
    const origin = point(distance);
    this.distance = distance;
    this.prompt = prompt;
    if (!this.bare) {
      this.mesh.geometry.dispose();
      this.mesh.geometry = gateStructure(distance, origin, true);
    }
    this.faceMaterial.opacity = 1;
    this.archPassed = false;
    this.mesh.position.copy(origin);
  }

  shape() {
    if (!this.bare) return;
    this.bare = false;
    this.mesh.geometry = gateStructure(this.distance, point(this.distance), true);
    this.boards.geometry = gatePanel();
  }

  get crossed() { return !!this.pass; }
  get passed() { return this.pass; }

  cross(lane: number, correct: boolean) {
    this.pass = { lane, correct, age: 0 };
    this.boards.setColorAt(lane, boardTint.set(correct ? "#a1ffcb" : "#a39c91"));
    if (!correct) this.boards.setColorAt(this.prompt.right, boardTint.set("#a1ffcb"));
    this.boards.instanceColor!.needsUpdate = true;
    if (correct) this.pulseChevrons(lane, 0);
  }

  private pulseChevrons(lane: number, age: number) {
    if (this.bare) return;
    const color = this.mesh.geometry.getAttribute("color") as THREE.BufferAttribute;
    const first = lane * CHEVRONS * CHEVRON_VERTICES;
    const t = THREE.MathUtils.clamp(age / CHEVRON_PULSE_SECONDS, 0, 1);
    const head = CHEVRONS - 3 + 2.5 * t;
    for (let i = CHEVRONS - 4; i < CHEVRONS; i++) {
      const strength = (1 - t) * Math.max(0, 1 - Math.abs(i - head) / 1.8);
      pulseTint.copy(CHEVRON_PAINT[lane]).lerp(CHEVRON_LIGHT[lane], strength);
      for (let vertex = first + i * CHEVRON_VERTICES; vertex < first + (i + 1) * CHEVRON_VERTICES; vertex++) {
        color.setXYZ(vertex, pulseTint.r, pulseTint.g, pulseTint.b);
      }
    }
    color.clearUpdateRanges();
    color.addUpdateRange((first + (CHEVRONS - 4) * CHEVRON_VERTICES) * 3, 12 * CHEVRON_VERTICES);
    color.needsUpdate = true;
  }

  animatePass(dt: number) {
    if (!this.pass) return false;
    const { lane, correct, age: before } = this.pass;
    const age = this.pass.age += dt;
    if (correct && before < CHEVRON_PULSE_SECONDS) this.pulseChevrons(lane, age);
    if (!correct && this.boards.visible) {
      const tilt = age <= 0.13 ? Math.sin(age / 0.13 * Math.PI / 2) : 1 - THREE.MathUtils.smoothstep(age, 0.13, 0.5);
      this.boardPose.position.set(laneOffset(lane), BANNER_Y - 0.13 * tilt, 0);
      this.boardPose.rotation.z = THREE.MathUtils.degToRad(5) * tilt;
      this.boardPose.updateMatrix();
      this.boards.setMatrixAt(lane, this.boardPose.matrix);
      this.boards.instanceMatrix.needsUpdate = true;
    }
    return age < 0.54 || !this.archPassed;
  }

  present(camera: THREE.PerspectiveCamera, speed: number) {
    this.archFadeRange.value = Math.max(12, speed) * ARCH_FADE_SECONDS;
    const depth = -this.eye.copy(this.mesh.position).addScaledVector(UP, BANNER_Y).applyMatrix4(camera.matrixWorldInverse).z;
    this.archPassed = camera.position.z < this.mesh.position.z - 1;
    const projection = camera.projectionMatrix.elements;
    // Set the closing distance from projected size, so a tall or wide lens cannot fill the screen with a board.
    const end = Math.max(FRAME_WIDTH * projection[0] / 1.02, FRAME_HEIGHT * projection[5] / 0.74);
    const length = Math.max(12, speed) * BOARD_FADE_SECONDS;
    this.faceMaterial.opacity = THREE.MathUtils.smoothstep(depth, end, end + length);
    this.boards.visible = this.faceMaterial.opacity > 0;
  }

  faces(): BoardFace[] {
    const faces = this.visibleFaces;
    faces.length = 0;
    for (const face of this.faceWorld) {
      const { world, lane } = face;
      const chosen = lane === this.pass?.lane;
      this.boards.getMatrixAt(lane, world);
      world.premultiply(this.boards.matrixWorld);
      face.opacity = this.faceMaterial.opacity * (chosen && !this.pass?.correct ? 0.80 : 1);
      faces.push(face);
    }
    return faces;
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.boards.geometry.dispose();
    this.boards.dispose();
    this.faceMaterial.dispose();
    this.archMaterial.dispose();
  }
}
