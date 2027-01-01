// A material that two sorts of shapes wear (somebody's skin on the face, which changes, and on the arms, which don't; a coat and the bag held beside it) has a program for each. three.js remembers only the last one: at
// every change it works out the whole description of the program anew and looks it up, forty times a picture on a full street. Here each sort's own notes are put away and taken out again.
import * as THREE from "three";
import { coming, waits } from "./shaders/pieces";
import { drawing } from "./thrift";

/** What three.js (r186) notes about a material's program (WebGLRenderer `getProgram`, `updateCommonMaterialProperties`). */
const NOTES = ["outputColorSpace", "batching", "batchingColor", "instancing", "instancingColor", "instancingMorph", "skinning", "morphTargets", "morphNormals", "morphColors", "morphTargetsCount", "numClippingPlanes", "numIntersection", "vertexAlphas", "vertexTangents", "toneMapping", "needsLights", "lightsStateVersion", "environment", "fog", "envMap", "envMapRotation", "lightProbeGrid", "currentProgram", "uniformsList"] as const;
type Notes = Record<string, unknown>;
interface Kept { sort: number; /** its values, and which state of it: with others the notes don't hold any more */ of: unknown; state: number; all: Map<number, Notes> }
type Direct = THREE.WebGLRenderer["renderBufferDirect"];

const known = new WeakSet<THREE.WebGLRenderer>();
export function sorts(r: THREE.WebGLRenderer) {
  if (known.has(r)) return; known.add(r);
  const P = r.properties as unknown as { get(m: object): Notes }, was = r.renderBufferDirect as Direct, kept = new WeakMap<object, Kept>();
  r.renderBufferDirect = function (this: THREE.WebGLRenderer, cam, scene, g, m, o, group) {
    if (coming.size && waits(g)) return; // (its numbers are still on their way to the card)
    const q = o as THREE.InstancedMesh & { isSkinnedMesh?: boolean; isBatchedMesh?: boolean }, bend = g.morphAttributes.position ?? g.morphAttributes.normal, sort = q.isBatchedMesh ? -1 : (q.isSkinnedMesh ? 1 : 0) + (q.isInstancedMesh ? (q.instanceColor ? 6 : 2) : 0) + (bend ? 8 * (bend.length + 1) : 0);
    const N = P.get(m), k = kept.get(m); if (!k) { if (N.currentProgram) kept.set(m, { sort, of: N.uniforms, state: m.version, all: new Map() }); }
    else if (k.sort !== sort && sort >= 0 && k.sort >= 0) {
      if (k.of !== N.uniforms || k.state !== m.version) { k.all.clear(); k.of = N.uniforms; k.state = m.version; }
      if (N.currentProgram && N.__version === m.version) { const own: Notes = k.all.get(k.sort) ?? {}; for (const n of NOTES) own[n] = N[n]; k.all.set(k.sort, own); } const mine = k.all.get(sort); if (mine) for (const n of NOTES) N[n] = mine[n]; k.sort = sort;
    }
    if (bend) drawing(g); was.call(this, cam, scene, g, m, o, group); if (bend) drawing(null);
  } as Direct;
}
