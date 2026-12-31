// Bones have no picture of their own, and yet three.js looks at every one of them for every picture and for every shade: with sixty people about they
// are three quarters of all it looks at (some 2700 of 3600 things at Maple Harbor's bank, a sixth of the page's own work for a picture). A skeleton
// that carries nothing (no cup, no bag, no cue) is passed over there. It moves as before; only the looking is saved. The moment something is put into
// a hand, or taken out of it, the skeleton says so itself.
import * as THREE from "three";

type Any = THREE.Object3D & { isBone?: boolean };
const known = new WeakSet<Any>();
const bare = (o: Any): boolean => o.children.every((c: Any) => c.isBone && bare(c));
const judge = (o: Any) => { let top = o; while ((top.parent as Any | null)?.isBone) top = top.parent!; top.visible = !bare(top); };
const changed = (e: { target: THREE.Object3D }) => judge(e.target);
const listen = (o: Any) => { if (known.has(o)) return; known.add(o); o.addEventListener("childadded", changed); o.addEventListener("childremoved", changed); for (const c of o.children as Any[]) if (c.isBone) listen(c); };
/** Now and then, for whoever has come since. */
export function restBones(root: THREE.Object3D) { for (const c of root.children as Any[]) if (!c.isBone) { if (c.children.length) restBones(c); } else if (!known.has(c)) { listen(c); judge(c); } }

/** Whoever is drawing a picture of the game just now (cinematic.ts). */
let card: THREE.WebGLRenderer | null = null;
export const drawing = (r: THREE.WebGLRenderer | null) => { card = r; };
/** Numbers that are new in every picture (bones, animals' joints) go to the card at once, before the first thing that needs them is drawn. Left to three.js they went in the middle of the drawing, one body after the other: on a full street the page
 *  waited there for two of its eight milliseconds. */
export function bring(t: THREE.Texture) { t.needsUpdate = true; card?.initTexture(t); }

/** Whoever bends is asked how large they are the first time they come into view, and three.js moves every one of their points with their bones for it: 40 to 60 ms each on a busy laptop, a picture that is missed.
 *  Their shape at rest and a metre round it hold them however they move. */
export function quickBounds() {
  THREE.SkinnedMesh.prototype.computeBoundingSphere = function (this: THREE.SkinnedMesh) {
    const g = this.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); (this.boundingSphere ??= new THREE.Sphere()).copy(g.boundingSphere!); this.boundingSphere.radius += 1;
  };
}
/** The same numbers as three.js puts together for every body in every picture and every shade (3300 bones a picture on the square), in a quarter of the time: nothing is copied to and fro, and the last row, always 0 0 0 1, isn't worked out.
 *  A body is asked for them two or three times a picture (for its own shade, for the street): where no bone has moved since, they stand already, here and on the card. */
export function quickBones() {
  const sums = new WeakMap<THREE.Skeleton, number>();
  THREE.Skeleton.prototype.update = function (this: THREE.Skeleton) {
    const B = this.bones, I = this.boneInverses, M = this.boneMatrices!; let sum = 0;
    for (let i = 0, n = B.length; i < n; i++) { const a = (B[i] as THREE.Bone | null)?.matrixWorld.elements; if (a) sum += (i + 1) * (a[0] * 1.13 + a[1] * 2.31 + a[2] * 3.77 + a[4] * 5.21 + a[5] * 7.43 + a[6] * 9.11 + a[8] * 10.7 + a[9] * 12.3 + a[10] * 13.9 + a[12] * 15.1 + a[13] * 17.9 + a[14] * 19.3); }
    if (this.boneTexture && sums.get(this) === sum) return; sums.set(this, sum);
    for (let i = 0, k = 0, n = B.length; i < n; i++, k += 16) {
      const b = I[i].elements, a = (B[i] as THREE.Bone | null)?.matrixWorld.elements; if (!a) { for (let j = 0; j < 16; j++) M[k + j] = b[j]; continue; }
      const a0 = a[0], a1 = a[1], a2 = a[2], a4 = a[4], a5 = a[5], a6 = a[6], a8 = a[8], a9 = a[9], a10 = a[10]; let x = b[0], y = b[1], z = b[2];
      M[k] = a0 * x + a4 * y + a8 * z; M[k + 1] = a1 * x + a5 * y + a9 * z; M[k + 2] = a2 * x + a6 * y + a10 * z; M[k + 3] = 0; x = b[4]; y = b[5]; z = b[6];
      M[k + 4] = a0 * x + a4 * y + a8 * z; M[k + 5] = a1 * x + a5 * y + a9 * z; M[k + 6] = a2 * x + a6 * y + a10 * z; M[k + 7] = 0; x = b[8]; y = b[9]; z = b[10];
      M[k + 8] = a0 * x + a4 * y + a8 * z; M[k + 9] = a1 * x + a5 * y + a9 * z; M[k + 10] = a2 * x + a6 * y + a10 * z; M[k + 11] = 0; x = b[12]; y = b[13]; z = b[14];
      M[k + 12] = a0 * x + a4 * y + a8 * z + a[12]; M[k + 13] = a1 * x + a5 * y + a9 * z + a[13]; M[k + 14] = a2 * x + a6 * y + a10 * z + a[14]; M[k + 15] = 1;
    }
    if (this.boneTexture) bring(this.boneTexture);
  };
}
