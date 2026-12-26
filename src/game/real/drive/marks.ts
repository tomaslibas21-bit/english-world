// The game's own marks in this look's pictures: the ring at the taxi, the way round a corner (a lane of light with chevrons that run
// along it from the street one is in into the one to take: the game's flat arrow there is hardly seen from behind a car), the bay to stop in, the keys over
// cars one may take. They stay what they are and where they are; they lie on this town's ground, and shine enough to be read
// in its light.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import type { DriveSource } from "./game";
import { decisionHeading, approach } from "../../taxi/route";
import { ground } from "./stance";

const paint = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uE: { value: 1 } }, vertexShader: "varying vec4 vK; attribute vec4 color; void main(){ vK = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec4 vK; uniform vec3 uC; uniform float uA, uE; void main(){ float a = uA * vK.a; vec3 c = uC * vK.rgb; gl_FragColor = vec4(c * uE, clamp(a, 0., 1.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
/** the lane of light: `aS` how far along it (m), `aU` across it (-1 to 1) */
const lane = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -8, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color() }, uA: { value: 1 }, uE: { value: 1 }, uT: { value: 0 }, uL: { value: 20 } }, vertexShader: "attribute vec2 aP; varying vec2 vP; void main(){ vP = aP; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: "varying vec2 vP; uniform vec3 uC; uniform float uA, uE, uT, uL; void main(){ float u = abs(vP.y), s = vP.x, w = fract((s - uT * 3.4) / 2.1 + u * .42), px = fwidth(s) / 2.1 + fwidth(u) * .42, ch = smoothstep(.0, px + .02, w) * (1. - smoothstep(.42, .42 + px + .02, w)) * (1. - smoothstep(.76, .82, u)); float edge = smoothstep(.86, .9, u) * (1. - smoothstep(.97, 1., u)), ends = smoothstep(0., 2.2, s)*smoothstep(-uL,-(uL-1.6),-s), m = max(ch, edge * .85), a = mix(.3, .94, m) * ends * uA * (1. - smoothstep(.98, 1., u)); /* (dark between them: read on bright paving, too) */ gl_FragColor = vec4(mix(vec3(.035, .03, .025), pow(uC, vec3(1.3)) * uE * 1.12, m), clamp(a, 0., 1.));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}" });
const N = 44, HALF = 1.15;
const M4 = new THREE.Matrix4(), AT = new THREE.Vector3(), SC = new THREE.Vector3();
export class Marks {
  /** what to draw over the picture: hangs in the game's own scene, only shown through here */ readonly group = new THREE.Group(); private arrow = lane(); private band = new THREE.Mesh(new THREE.BufferGeometry(), this.arrow); private way = ""; private bay = paint(); private back: (() => void)[] = []; private t = 0;
  constructor(private G: DriveSource) { const I: number[] = []; for (let i = 0; i < N; i++) { const q = i * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } const g = this.band.geometry; g.setIndex(I); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3)); g.setAttribute("aP", new THREE.BufferAttribute(new Float32Array((N + 1) * 4), 2)); this.band.frustumCulled = false; }
  /** lays the lane from the street one comes along round the corner `at` and `far` metres into the right one */
  private lay(far: number) {
    const T = this.G.taxi!, run = T["run"]; if (!run) return false; const i = run.feedback?.index ?? run.index, D = run.route.decisions[i], id = `${run.route.id}:${i}:${far}`; if (!D) return false; if (id === this.way) return true; this.way = id;
    const P = approach(run.route, i), b = D.at, a = P[P.length - 2], l = Math.hypot(b.x - a.x, b.z - a.z) || 1, back = Math.min(8, l * 0.8), y = decisionHeading(run.route, i), x0 = b.x - ((b.x - a.x) / l) * back, z0 = b.z - ((b.z - a.z) / l) * back, x1 = b.x + Math.sin(y) * back, z1 = b.z + Math.cos(y) * back, x2 = b.x + Math.sin(y) * (3 + far), z2 = b.z + Math.cos(y) * (3 + far), rest = Math.hypot(x2 - x1, z2 - z1), bend = back * 1.65, total = bend + rest, p = this.band.geometry.getAttribute("position"), q = this.band.geometry.getAttribute("aP"); let s = 0, X = x0, Z = z0;
    const at = (d: number): [number, number, number, number] => { if (d >= bend) { const t = (d - bend) / (rest || 1); return [x1 + (x2 - x1) * t, z1 + (z2 - z1) * t, Math.sin(y), Math.cos(y)]; } const t = d / bend, u = 1 - t, dx = 2 * u * (b.x - x0) + 2 * t * (x1 - b.x), dz = 2 * u * (b.z - z0) + 2 * t * (z1 - b.z), n = Math.hypot(dx, dz) || 1; return [u * u * x0 + 2 * u * t * b.x + t * t * x1, u * u * z0 + 2 * u * t * b.z + t * t * z1, dx / n, dz / n]; };
    for (let k = 0; k <= N; k++) { const [x, z, dx, dz] = at((k / N) * total); s += Math.hypot(x - X, z - Z); X = x; Z = z; for (const e of [0, 1]) { const o = e ? HALF : -HALF, ax = x + dz * o, az = z - dx * o; p.setXYZ(k * 2 + e, ax, ground(ax, az) + 0.035, az); q.setXY(k * 2 + e, s, e ? 1 : -1); } } p.needsUpdate = q.needsUpdate = true; this.arrow.uniforms.uL.value = s; return true;
  }
  /** gets them ready for one picture; `more`: something else of the game's to draw with them (its guide lights) */
  begin(dt: number, exposure: number, more: THREE.Object3D | null, cam?: THREE.PerspectiveCamera, high = 1): THREE.Object3D | null {
    const T = this.G.taxi, list: THREE.Object3D[] = more ? [more] : [], put = (o: THREE.Object3D, y: number) => { const was = o.position.y; o.position.y = y; this.back.push(() => { o.position.y = was; }); list.push(o); }, dress = (m: THREE.Mesh, q: THREE.ShaderMaterial, k: number) => { const was = m.material as THREE.MeshBasicMaterial; q.uniforms.uC.value.copy(was.color); q.uniforms.uA.value = Math.min(1, (was.transparent ? was.opacity : 0.92) * k); m.material = q; this.back.push(() => { m.material = was; }); };
    this.t += dt; for (const q of [this.arrow, this.bay]) q.uniforms.uE.value = 1.35 / exposure; this.arrow.uniforms.uT.value = this.t;
    const school = this.G.surfStart; if (EDITION.id === "es" && school?.visible) list.push(school);
    // The diamonds follow the helms, including the lanchas on the sand. Rides hides them as soon as one boards.
    const boats = this.G.rides["marks"]; if (EDITION.id === "es" && boats?.visible && boats.count) list.push(boats);
    const K = this.G.rides["parkingKeys"]; if (K.visible && K.count) { const c = (K.material as THREE.MeshBasicMaterial).color, was = c.clone(); c.multiplyScalar(1.1 / exposure); this.back.push(() => c.copy(was)); if (!cam || this.key(K, cam, high)) list.push(K); }
    if (T) {
      const M = T["marker"], H = T["highlight"], S = T["stopBay"]?.root; if (M.visible) { put(M, ground(M.position.x, M.position.z) + 0.03); for (const o of [T["ring"], T["halo"]]) { const c = o.material.color, was = c.clone(); c.multiplyScalar(1.3 / exposure); this.back.push(() => c.copy(was)); } }
      if (H.visible && this.lay(H.scale.z)) { this.arrow.uniforms.uC.value.copy(H.material.color); this.arrow.uniforms.uA.value = Math.min(1, 0.5 + H.material.opacity * 0.8); list.push(this.band); }
      if (S?.visible) { put(S, ground(S.position.x, S.position.z) + 0.03); S.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && m.visible) { if (!(m.material as THREE.MeshBasicMaterial).transparent) dress(m, this.bay, 0.95); else { const c = (m.material as THREE.MeshBasicMaterial).color, was = c.clone(); c.multiplyScalar(1.2 / exposure); this.back.push(() => c.copy(was)); } } }); }
    }
    this.group.children = list; return list.length ? this.group : null;
  }
  /** One key only: over the nearest car one can take, from 5.5 m on, small (a fortieth of the picture's height), turned to the camera. */
  private key(K: THREE.InstancedMesh, cam: THREE.PerspectiveCamera, high: number): boolean {
    const me = this.G.rides.host.player.root.position, n = K.count; let best = -1, near = 5.5; for (let i = 0; i < n; i++) { K.getMatrixAt(i, M4); const d = Math.hypot(M4.elements[12] - me.x, M4.elements[14] - me.z); if (d < near) { near = d; best = i; } } if (best < 0) return false;
    const first = new THREE.Matrix4(); K.getMatrixAt(0, first); K.getMatrixAt(best, M4); AT.setFromMatrixPosition(M4); AT.y += ground(AT.x, AT.z); const px = Math.max(17, high / 40), far = AT.distanceTo(cam.position), k = (px / high) * 2 * far * Math.tan((cam.fov * Math.PI) / 360) / 0.78 * Math.min(1, (5.5 - near) / 0.7); M4.makeRotationFromQuaternion(cam.quaternion).scale(SC.setScalar(Math.max(1e-3, k))).setPosition(AT); K.setMatrixAt(0, M4); K.count = 1; K.instanceMatrix.needsUpdate = true;
    this.back.push(() => { K.setMatrixAt(0, first); K.count = n; K.instanceMatrix.needsUpdate = true; }); return true;
  }
  end() { for (const f of this.back.reverse()) f(); this.back.length = 0; this.group.children = []; }
  dispose() { this.arrow.dispose(); this.band.geometry.dispose(); this.bay.dispose(); }
}
