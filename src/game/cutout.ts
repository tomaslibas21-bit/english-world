// Whatever thin thing still stands right on the line from the follow camera to the player (a lamp post, a sign's pole,
// the edge of an awning: too thin for the camera to come in for, occlusion.ts) is drawn see-through there: a fine
// dither in a narrow tube round that line, between just after the camera and just before the player. Every surface of
// the town learns it once (its materials' shaders); `CUT.r` 0 turns it off (indoors, in a conversation): then they
// draw exactly as before.
import * as THREE from "three";

/** The tube: from `a` (the camera) to `b` (the player's chest), `r` m round (0: off). Shared by every material. */
export const CUT = { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, r: { value: 0 } };

const originalShaders = new WeakMap<THREE.Material, { compile: THREE.Material["onBeforeCompile"]; key: string }>();
const cutoutShaders = new WeakSet<THREE.WebGLProgramParametersWithUniforms>();
const boardMaterials = new WeakMap<THREE.Material, THREE.Material>();
const hiddenBoards = { value: 0 };
let boardDepth: THREE.MeshDepthMaterial | undefined;

export type MergedBoard = { id: number; bounds: THREE.Box3 };

/** Give each freestanding board one ID across its existing scenery and sign-atlas batches. */
export class MergedBoards {
  private boards: MergedBoard[] = [];

  add() {
    const board = { id: this.boards.length + 1, bounds: new THREE.Box3() };
    this.boards.push(board);
    return board;
  }

  padBounds() {
    for (const { bounds } of this.boards) bounds.expandByScalar(0.24);
  }

  update(camera: THREE.Vector3, feet: THREE.Vector3, enabled: boolean) {
    let mask = 0;
    if (enabled) for (let i = 0; i < this.boards.length; i++) {
      if (boardBlocksView(this.boards[i].bounds, camera, feet)) mask |= 1 << this.boards[i].id;
    }
    hiddenBoards.value = mask;
  }
}

export function boardPart(geometry: THREE.BufferGeometry, board?: MergedBoard) {
  if (!board) return geometry;
  geometry.computeBoundingBox();
  board.bounds.union(geometry.boundingBox!);
  geometry.userData.boardId = board.id;
  return geometry;
}

export function mergeBoardIds(geometry: THREE.BufferGeometry, parts: readonly THREE.BufferGeometry[]) {
  if (!parts.some((part) => part.userData.boardId)) return;
  const ids = new Uint8Array(geometry.getAttribute("position").count);
  let offset = 0;
  for (const part of parts) {
    const end = offset + part.getAttribute("position").count;
    if (part.userData.boardId) ids.fill(part.userData.boardId, offset, end);
    offset = end;
  }
  geometry.setAttribute("boardId", new THREE.BufferAttribute(ids, 1));
}

/** Teaches the see-through tube to the materials of every plain mesh under `root` (not the instanced props, which fade
 *  whole, fade.ts; not the people). */
export function withCutout(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (o.userData.wholeBoard || !m.isMesh || (o as THREE.InstancedMesh).isInstancedMesh || (o as THREE.SkinnedMesh).isSkinnedMesh) return;
    if (m.geometry.hasAttribute("boardId") && !Array.isArray(m.material)) {
      m.material = boardMaterial(m.material);
      if (m.castShadow) m.customDepthMaterial = boardDepth ??= makeBoardDepth();
    } else for (const mat of Array.isArray(m.material) ? m.material : [m.material]) patch(mat);
  });
}

const boardRay = new THREE.Ray(), boardHit = new THREE.Vector3();

/** Test the segment from the lens to the learner's torso against a board's padded bounds. */
export function boardBlocksView(bounds: THREE.Box3, camera: THREE.Vector3, feet: THREE.Vector3) {
  boardRay.origin.copy(camera);
  const direction = boardRay.direction.subVectors(feet, camera);
  direction.y += 1.2;
  const length = direction.length();
  if (length === 0) return false;
  if (bounds.containsPoint(camera)) return true;
  direction.divideScalar(length);
  return boardRay.intersectBox(bounds, boardHit) !== null && boardHit.distanceToSquared(camera) < length * length;
}

function boardVertex(shader: { vertexShader: string; uniforms: Record<string, THREE.IUniform> }, varying: boolean) {
  shader.uniforms.uHiddenBoards = hiddenBoards;
  shader.vertexShader = shader.vertexShader
    .replace("#include <common>", `#include <common>
      attribute float boardId;
      uniform int uHiddenBoards;
      ${varying ? "varying float vBoardId;" : ""}`)
    .replace("#include <project_vertex>", `#include <project_vertex>
      ${varying ? "vBoardId = boardId;" : ""}
      if ((uHiddenBoards & (1 << int(boardId))) != 0) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`);
}

function makeBoardDepth() {
  const material = new THREE.MeshDepthMaterial();
  material.onBeforeCompile = (shader) => boardVertex(shader, false);
  return material;
}

function boardMaterial(source: THREE.Material) {
  let material = boardMaterials.get(source);
  if (!material) {
    material = source.clone();
    const original = originalShaders.get(source);
    const key = original?.key ?? source.customProgramCacheKey();
    material.onBeforeCompile = original?.compile ?? source.onBeforeCompile;
    material.customProgramCacheKey = () => key;
    patch(material, true);
    boardMaterials.set(source, material);
    boardMaterials.set(material, material);
  }
  return material;
}

function patch(m: THREE.Material, boards = false) {
  if (!m || originalShaders.has(m) || (m as THREE.ShaderMaterial).isShaderMaterial) return;
  const prev = m.onBeforeCompile;
  const before = m.customProgramCacheKey();
  originalShaders.set(m, { compile: prev, key: before });
  m.onBeforeCompile = (sh, r) => {
    // A material can call another patched material's hook on the same shader. Only the
    // outermost hook knows whether this mesh needs board clipping.
    if (cutoutShaders.has(sh)) return prev.call(m, sh, r);
    cutoutShaders.add(sh);
    prev?.call(m, sh, r);
    if (!sh.vertexShader.includes("#include <project_vertex>") || !sh.fragmentShader.includes("void main() {")) return;
    if (boards) boardVertex(sh, true);
    sh.uniforms.uCutA = CUT.a;
    sh.uniforms.uCutB = CUT.b;
    sh.uniforms.uCutR = CUT.r;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCutW;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vCutW;\nuniform vec3 uCutA;\nuniform vec3 uCutB;\nuniform float uCutR;"
        + (boards ? "\nvarying float vBoardId;" : ""))
      .replace("void main() {", `void main() {
	if (uCutR > 0.0${boards ? " && vBoardId < 0.5" : ""}) {
		vec3 ab = uCutB - uCutA;
		float t = clamp(dot(vCutW - uCutA, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0);
		if (t > 0.03 && t < 0.9 && length(vCutW - (uCutA + ab * t)) < uCutR && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < 0.8) discard;
	}`);
  };
  m.customProgramCacheKey = () => before + (boards ? "|cut-boards" : "|cut");
}
