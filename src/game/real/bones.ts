// Bones have no picture of their own, and yet three.js looks at every one of them for every picture and for every shade: with sixty people about they
// are three quarters of all it looks at (some 2700 of 3600 things at Maple Harbor's bank, a sixth of the page's own work for a picture). A skeleton
// that carries nothing (no cup, no bag, no cue) is passed over there. It moves as before; only the looking is saved. The moment something is put into
// a hand, or taken out of it, the skeleton says so itself.
import type * as THREE from "three";

type Any = THREE.Object3D & { isBone?: boolean };
const known = new WeakSet<Any>();
const bare = (o: Any): boolean => o.children.every((c: Any) => c.isBone && bare(c));
const judge = (o: Any) => { let top = o; while ((top.parent as Any | null)?.isBone) top = top.parent!; top.visible = !bare(top); };
const changed = (e: { target: THREE.Object3D }) => judge(e.target);
const listen = (o: Any) => { if (known.has(o)) return; known.add(o); o.addEventListener("childadded", changed); o.addEventListener("childremoved", changed); for (const c of o.children as Any[]) if (c.isBone) listen(c); };
/** Now and then, for whoever has come since. */
export function restBones(root: THREE.Object3D) { for (const c of root.children as Any[]) if (!c.isBone) { if (c.children.length) restBones(c); } else if (!known.has(c)) { listen(c); judge(c); } }
