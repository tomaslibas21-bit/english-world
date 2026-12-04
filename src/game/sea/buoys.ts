import * as THREE from "three";
import { boardId, FACE_SIZES, type BoardFace } from "../kit/boardFaces";
import type { Prompt } from "../road/words";
import { SEA_LEVEL } from "../water";
import { seaSwell as swell } from "./backdrop";
import { colourMerge } from "../world/util";
import { LANE_WIDTH, laneOffset } from "./course";

const BOARD_Y = 2.42;
export const BUOY_RADIUS = 1;
export const SEA_LANE_PAINT = ["#ee5835", "#54ad9b", "#a39bdd"];
const PANEL_WIDTH = 6.4, PANEL_HEIGHT = 2.78;
export const SEA_BOARD_FRAME = [PANEL_WIDTH + 0.16, PANEL_HEIGHT + 0.15, FACE_SIZES.sea[2]] as const;
const ROPE_COLOR = "#604c38";
export const SEA_ROPE_RADIUS = 0.035;
const ROPE_LOW_Y = Math.max(FACE_SIZES.sea[1] / 2 + 0.19, SEA_BOARD_FRAME[1] / 2 + SEA_ROPE_RADIUS);
const ROPE_END_Y = ROPE_LOW_Y + 0.17;
const MAST_EYE_Y = BOARD_Y + ROPE_END_Y;
const FLOAT_Z = FACE_SIZES.sea[2];
const DROP_AHEAD = 36;
const DROP_HEIGHT = 3.6;
export const SEA_BOARD_DROP = 0.56;
export const SEA_BOARD_REST = 0.5;
const LANES = [0, 1, 2];
const BUOYS = [-1.5, -0.5, 0.5, 1.5].map((lane) => lane * LANE_WIDTH);
const PASS_SECONDS = 0.65;
type Part = [THREE.BufferGeometry, THREE.ColorRepresentation];

export function seaBoardLanding(age: number) {
  const left = 1 - THREE.MathUtils.clamp(age / SEA_BOARD_DROP, 0, 1);
  const rest = SEA_BOARD_DROP + SEA_BOARD_REST;
  return { lift: DROP_HEIGHT * left ** 3, swell: THREE.MathUtils.smoothstep(age, rest, rest + 1.2) };
}

export function seaBoardRope() {
  // Keep the rope in the label's plane so the clearance holds under perspective and roll.
  return new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-LANE_WIDTH / 2, ROPE_END_Y, FLOAT_Z),
    new THREE.Vector3(0, ROPE_LOW_Y - 0.17, FLOAT_Z),
    new THREE.Vector3(LANE_WIDTH / 2, ROPE_END_Y, FLOAT_Z),
  );
}

function buoyGeometry() {
  const mastLength = MAST_EYE_Y - 1.105;
  const lathe = (profile: [number, number][]) => new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 12);
  return colourMerge([
    [lathe([[0, -0.30], [0.65, -0.27], [0.96, -0.06], [BUOY_RADIUS, 0.17], [0.96, 0.38]]), "#ee5835"],
    [lathe([[0.96, 0.38], [0.9, 0.61]]), "#fff9e7"],
    [lathe([[0.9, 0.61], [0.76, 0.85], [0.49, 1.06], [0.27, 1.13], [0, 1.13]]), "#ff6940"],
    [new THREE.CylinderGeometry(0.09, 0.19, mastLength, 8).translate(0, MAST_EYE_Y - mastLength / 2, 0), "#db5739"],
    [new THREE.CylinderGeometry(0.19, 0.24, 0.14, 8).translate(0, MAST_EYE_Y, 0), "#3b4c51"],
    [new THREE.SphereGeometry(0.23, 8, 6).translate(0, MAST_EYE_Y + 0.17, 0), "#ffdc83"],
  ]);
}

function boardGeometry(paint: string) {
  const top = PANEL_HEIGHT / 2;
  const parts: Part[] = [
    [new THREE.BoxGeometry(SEA_BOARD_FRAME[0], SEA_BOARD_FRAME[1], 0.26).translate(0, 0, 0.06), paint],
    [new THREE.BoxGeometry(PANEL_WIDTH, PANEL_HEIGHT, 0.11).translate(0, 0, 0.19), "#fff4db"],
    [new THREE.TubeGeometry(seaBoardRope(), 8, SEA_ROPE_RADIUS, 5), ROPE_COLOR],
    ...[-1, 1].map((side): Part => [
      new THREE.CylinderGeometry(0.055, 0.055, 0.065, 8).rotateX(Math.PI / 2).translate(side * (PANEL_WIDTH / 2 - 0.28), top, 0.23),
      "#a97749",
    ]),
  ];
  return colourMerge(parts);
}

export class SeaGate {
  readonly mesh = new THREE.Group();
  private readonly floats = new THREE.InstancedMesh(buoyGeometry(),
    new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }), BUOYS.length);
  private readonly material = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false });
  private readonly boards = SEA_LANE_PAINT.map((paint) => new THREE.Mesh(boardGeometry(paint), this.material));
  private readonly faceWorld: BoardFace[] = this.boards.map((board, lane) => ({ lane, world: board.matrixWorld, opacity: 0, interactive: true }));
  private readonly visibleFaces: BoardFace[] = [];
  private readonly heights = new Float32Array(BUOYS.length);
  private readonly floatPose = new THREE.Object3D();
  private dropAge?: number;
  private posedAt?: number;
  private pass?: { lane: number; correct: boolean; age: number; material: THREE.MeshLambertMaterial; green: boolean };

  constructor(readonly distance: number, readonly prompt: Prompt, x: number, z: number,
    readonly id = boardId(), private readonly early = false) {
    if (early) this.dropAge = SEA_BOARD_DROP + SEA_BOARD_REST;
    this.mesh.position.set(x, SEA_LEVEL, z);
    this.floats.frustumCulled = false;
    this.mesh.add(this.floats, ...this.boards);
  }

  get crossed() { return !!this.pass; }
  /** How much of the floats is showing (0–1), for the rings on the water around them. */
  get shown() { return this.floats.material.opacity; }

  cross(lane: number, correct: boolean) {
    const material = this.material.clone();
    if (!correct) material.color.set("#787479");
    this.boards[lane].material = material;
    this.pass = { lane, correct, age: 0, material, green: false };
  }

  presentAnswer(labels: { isWordInFrame(id: number, lane: number): boolean }) {
    const pass = this.pass;
    if (!pass?.correct) return;
    const readable = labels.isWordInFrame(this.id, pass.lane);
    if (pass.green === readable) return;
    pass.green = readable;
    pass.material.color.set(readable ? "#a2ff9b" : "#ffffff");
    pass.material.emissive.set("#45ec63");
    pass.material.emissiveIntensity = readable ? 0.55 : 0;
  }

  pose(time: number, ahead: number, visibility = 1, dt?: number) {
    const { x, z } = this.mesh.position, pass = this.pass;
    if (this.dropAge !== undefined) this.dropAge += dt ?? Math.max(0, time - (this.posedAt ?? time));
    else if (ahead <= DROP_AHEAD) this.dropAge = pass ? SEA_BOARD_DROP : 0;
    this.posedAt = time;
    const landing = seaBoardLanding(this.dropAge ?? 0);
    if (pass) pass.age += dt ?? 0;
    const age = pass ? Math.min(1, pass.age / PASS_SECONDS) : 0;
    const opacity = pass ? 1 - THREE.MathUtils.smoothstep(age, 0.28, 1) : this.early ? 1 : visibility;
    this.mesh.visible = opacity > 0;
    this.floats.material.opacity = opacity;
    this.material.opacity = pass || this.dropAge === undefined ? 0 : THREE.MathUtils.smoothstep(ahead, 1, 7) * opacity;
    if (pass) pass.material.opacity = opacity * (pass.correct ? 0.93 : 0.59);
    if (!this.mesh.visible) return !pass;

    const { heights } = this;
    for (let i = 0; i < BUOYS.length; i++) {
      const offset = BUOYS[i];
      const y = swell(x + offset, z, time) + Math.sin(time * 1.45 + i * 1.8) * 0.095;
      this.floatPose.position.set(offset, y, FLOAT_Z);
      this.floatPose.rotation.z = Math.sin(time * 1.65 + i * 0.9) * 0.065;
      this.floatPose.updateMatrix();
      this.floats.setMatrixAt(i, this.floatPose.matrix);
      heights[i] = y;
    }
    this.floats.instanceMatrix.needsUpdate = true;
    for (const lane of LANES) {
      const board = this.boards[lane], a = heights[lane], b = heights[lane + 1];
      const reacting = lane === pass?.lane;
      board.position.set(laneOffset(lane), BOARD_Y + landing.lift + landing.swell * (a + b) / 2, 0);
      board.rotation.z = landing.swell * Math.atan2(b - a, LANE_WIDTH) + (reacting && !pass.correct ? -0.31 + 0.14 * age : 0);
      if (reacting) board.scale.setScalar(0.64 - 0.08 * age);
      board.visible = reacting || this.material.opacity > 0;
    }
    this.mesh.updateMatrixWorld(true);
    return true;
  }

  faces(): BoardFace[] {
    const faces = this.visibleFaces;
    faces.length = 0;
    if (this.mesh.visible) for (const face of this.faceWorld) {
      const board = this.boards[face.lane];
      if (!board.visible || board.material.opacity <= 0) continue;
      face.opacity = board.material.opacity;
      face.interactive = !this.pass;
      faces.push(face);
    }
    return faces;
  }

  debugLanding() {
    return { age: this.dropAge, duration: SEA_BOARD_DROP, ahead: DROP_AHEAD, settledY: this.mesh.position.y + BOARD_Y };
  }

  dispose() {
    this.mesh.removeFromParent();
    this.floats.geometry.dispose();
    this.floats.material.dispose();
    this.floats.dispose();
    for (const board of this.boards) board.geometry.dispose();
    this.material.dispose();
    this.pass?.material.dispose();
  }
}
