// Small helpers for the games' scenes: the soft dark under a thing that stands on a table, and steam.
import { anew } from "../thrift";
import * as THREE from "three";

let spot: THREE.CanvasTexture | null = null, plane: THREE.PlaneGeometry | null = null; const mats = new Map<number, THREE.MeshBasicMaterial>();
/** The shade under a thing `w` by `d` metres; `k`: how dark. Lay it a millimetre over the table. */
export function contact(w: number, d: number, k = 0.5): THREE.Mesh {
  if (!spot) { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d")!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.5, "rgba(0,0,0,.72)"); g.addColorStop(0.78, "rgba(0,0,0,.22)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); spot = new THREE.CanvasTexture(c); anew(() => { spot = null; mats.clear(); }); plane = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); }
  let m = mats.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: 0, map: spot, transparent: true, opacity: k, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); m.name = "real-contact"; mats.set(k, m); } const o = new THREE.Mesh(plane!, m); o.scale.set(w, 1, d); o.renderOrder = -1; o.name = "real-contact"; return o;
}
let puff: THREE.PlaneGeometry | null = null;
/** Steam over something hot: thin veils that rise, turn and fade. */
export class Steam {
  readonly group = new THREE.Group(); private m: THREE.ShaderMaterial; private o: THREE.Mesh;
  constructor(time: { value: number }, w: number, h: number, /** its colour: brighter where it rises before a lit wall */ c: [number, number, number] = [0.55, 0.53, 0.5]) {
    puff ??= new THREE.PlaneGeometry(1, 1, 1, 8).translate(0, 0.5, 0); this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { t: time, k: { value: 0 }, s: { value: Math.random() * 10 }, c: { value: new THREE.Vector3(...c) } },
      vertexShader: "varying vec2 v; uniform float t, s; void main(){ v = uv; vec3 p = position; p.x *= .5 + .8 * uv.y; p.x += sin(uv.y * 5. - t * 1.7 + s) * .18 * uv.y; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }",
      fragmentShader: "varying vec2 v; uniform float t, k, s; uniform vec3 c; float h(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1.)), f.x), f.y); } void main(){ vec2 p = vec2(v.x * 3. + s, v.y * 3.4 - t * .85); float a = n(p + n(p * 1.7) * .9) * .65 + n(p * 2.3) * .35; a = smoothstep(.30, .95, a) * smoothstep(0., .16, v.y) * smoothstep(-1.,-.35,-v.y) * smoothstep(-.5,-.18,-abs(v.x-.5)); gl_FragColor = vec4(c, a * .42 * k); }" });
    this.o = new THREE.Mesh(puff, this.m); this.o.scale.set(w * 2.2, h, 1); this.o.frustumCulled = false; this.o.renderOrder = 4; this.o.name = "steam"; this.group.add(this.o);
  }
  update(cam: THREE.Camera, k: number) { this.o.visible = k > 0.01; this.m.uniforms.k.value = k; this.group.updateWorldMatrix(true, false); const e = this.group.matrixWorld.elements; this.group.rotation.y = 0; this.o.rotation.y = Math.atan2(cam.position.x - e[12], cam.position.z - e[14]); }
  dispose() { this.m.dispose(); }
}
