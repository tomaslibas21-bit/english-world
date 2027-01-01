import { expect, it } from "vitest";
import * as THREE from "three";
import { THRIFT, drawing, thinMorphs } from "../src/game/real/thrift";

// What three.js (r186, WebGLMorphtargets.update) does with a shape that changes when it is drawn for the first time.
function asThree(g: THREE.BufferGeometry, max = 16384) {
  const P = g.morphAttributes.position as THREE.BufferAttribute[], N = g.morphAttributes.normal as THREE.BufferAttribute[] | undefined, per = N ? 2 : 1; let width = g.attributes.position.count * per, height = 1; if (width > max) { height = Math.ceil(width / max); width = max; }
  const buffer = new Float32Array(width * height * 4 * P.length), t = new THREE.DataArrayTexture(buffer as never, width, height, P.length), v = new THREE.Vector4(); t.type = THREE.FloatType; t.needsUpdate = true;
  P.forEach((p, i) => { const n = N?.[i], at = width * height * 4 * i; for (let j = 0; j < p.count; j++) { const k = at + j * per * 4; v.fromBufferAttribute(p, j); buffer[k] = v.x; buffer[k + 1] = v.y; buffer[k + 2] = v.z; if (n) { v.fromBufferAttribute(n, j); buffer[k + 4] = v.x; buffer[k + 5] = v.y; buffer[k + 6] = v.z; } } });
  const im = t.image as unknown as { data: Uint16Array | null }, sent = Uint16Array.from(im.data!); t.onUpdate!(t); return { sent, left: im.data, type: t.type };
}
const face = (n: number, normals: boolean) => {
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)), some = (seed: number) => new THREE.BufferAttribute(Float32Array.from({ length: n * 3 }, (_, i) => ((i * 7 + seed) % 5 ? 0 : Math.sin(i * 1.7 + seed) * 0.013)), 3);
  g.morphAttributes.position = [1, 2, 3].map(some); if (normals) g.morphAttributes.normal = [4, 5, 6].map(some); return g;
};

it("faces that change reach the card with the same numbers as three.js writes, and keep their own", () => {
  THRIFT.on = true; thinMorphs();
  for (const [n, normals] of [[50, true], [50, false], [9000, true]] as const) {
    const plain = face(n, normals), mine = face(n, normals), own = mine.morphAttributes.position!.slice(), slow = asThree(plain); drawing(mine); const fast = asThree(mine); drawing(null);
    expect(fast.type).toBe(THREE.HalfFloatType); expect(fast.left).toBeNull(); expect(mine.morphAttributes.position).toEqual(own); expect(mine.morphAttributes.position![0]).toBe(own[0]);
    const f = THREE.DataUtils.fromHalfFloat; expect(fast.sent.length).toBe(slow.sent.length); let most = 0; for (let i = 0; i < slow.sent.length; i++) most = Math.max(most, Math.abs(f(fast.sent[i]) - f(slow.sent[i]))); expect(most).toBeLessThan(2e-5);
  }
  THRIFT.on = false;
});
