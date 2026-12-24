// The two small guardians of the grotto, Kin and Nikté: figures of clay and moss (tools/real/grotto/alux.py) that turn
// their heads, breathe and nod while they speak, and whose amber eyes shine a little. Where they stand, and when they
// talk, is the game's business.
import * as THREE from "three";
import { ALUXES } from "../../cave/plan";
import type { Tier } from "../materials";
import { unpack } from "./data";
import type { Grotto } from "./index";
import { NOISE3, OUT_GLSL, lightGlsl } from "./shade";
import { cellAt } from "./index";

export class Alux {
  readonly root = new THREE.Group(); private head = new THREE.Group(); private time = 0; private yaw = 0; private pitch = 0; private say = 0; private uTalk = { value: 0 }; private mats = false; private lift: number;
  constructor(private g: Grotto, private tier: Tier, readonly sits: boolean, seat: number, readonly eye: number, neck: number, private body: THREE.Mesh, private face: THREE.Mesh, private cell: number) { this.lift = seat; this.head.position.y = neck; face.position.y = -neck; this.head.add(face); this.root.add(body, this.head); this.root.visible = false; g.scene.add(this.root); }
  update(dt: number, ch: { root: THREE.Object3D; talking?: number; mouthOpen?: number } | null, look: THREE.Vector3) {
    const c = this.g.cells[this.cell]; if (!ch || !c) { this.root.visible = false; return; } if (!this.mats) { this.mats = true; this.body.material = this.face.material = this.clay(c.room); } this.root.visible = c.group.visible; this.time += dt;
    const p = ch.root.position; this.root.position.set(p.x, (this.sits ? 0 : p.y) + this.lift, p.z); this.root.rotation.y = ch.root.rotation.y; const a = this.root.position, near = Math.hypot(look.x - a.x, look.z - a.z), turn = Math.atan2(look.x - a.x, look.z - a.z) - this.root.rotation.y, d = Math.atan2(Math.sin(turn), Math.cos(turn)), see = near < 7 && Math.abs(d) < 1.9, k = 1 - Math.exp(-dt * 3.2), t = this.time;
    this.yaw += ((see ? Math.max(-1.05, Math.min(1.05, d)) : Math.sin(t * 0.23) * 0.5) - this.yaw) * k; this.pitch += ((see ? -Math.max(-0.1, Math.min(0.55, Math.atan2(look.y - a.y - this.eye, Math.max(0.6, near)))) : 0.05) - this.pitch) * k; const open = (ch.talking ?? 0) > 0 ? ch.mouthOpen ?? 0 : 0; this.say += (open - this.say) * (1 - Math.exp(-dt * 16)); this.uTalk.value = this.say;
    this.head.rotation.set(this.pitch + Math.sin(t * 7.3) * 0.02 * this.say + this.say * 0.05, this.yaw, Math.sin(t * 0.6) * 0.03 + Math.sin(t * 3.1) * 0.05 * this.say, "YXZ"); this.body.rotation.z = Math.sin(t * 0.6) * 0.012; this.body.scale.set(1, 1 + Math.sin(t * 1.5) * 0.004, 1);
  }
  private clay(room: Record<string, THREE.IUniform>) { const S = this.g.shared, B = this.g.books; return new THREE.ShaderMaterial({ uniforms: { ...S, ...room, uRel: { value: B.rel }, uCol: { value: B.col }, uTalk: this.uTalk, uEye: { value: this.sits ? new THREE.Vector4(0.044, 0.436, 0.0205, 0.0165) : new THREE.Vector4(0.044, 0.686, 0.0205, 0.0165) } } as unknown as Record<string, THREE.IUniform>,
    vertexShader: "attribute vec4 aC; varying vec3 vW, vN, vO, vM; varying vec4 vC; void main(){ vC = aC; vC.rgb *= vC.rgb; vO = position; vM = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `precision highp sampler2DArray; varying vec3 vW, vN, vO, vM; varying vec4 vC; uniform sampler2DArray uRel, uCol; uniform float uEV, uTalk; uniform vec4 uEye; ${NOISE3} ${lightGlsl(this.tier === "pc" ? 8 : 4)}
      void main(){ vec3 a = abs(vM), p = vO * 2.6; bool x = a.x > a.y && a.x > a.z, y = !x && a.y > a.z; vec2 u = x ? p.zy : y ? p.xz : p.xy; float shine = 0.; vec2 ey = (vec2(abs(vO.x), vO.y) - uEye.xy) / uEye.zw; float er = length(ey); bool eye = vO.z > .07 && er < 1.15; float jade = smoothstep(.02, .1, vC.a) * (1. - smoothstep(.3, .5, vC.a)); vec4 r = texture(uRel, vec3(u, 0.)); vec3 g = texture(uCol, vec3(u, 0.)).rgb; vec2 q = (r.xy * 2. - 1.) * (1. - shine) * .5; vec3 e = x ? vec3(0., q.y, q.x) : y ? vec3(q.x, 0., q.y) : vec3(q.x, q.y, 0.); vec3 N = normalize(normalize(vN) + e), V = normalize(cameraPosition - vW);
        vec3 alb = vC.rgb * mix(clamp(.35 + dot(g * g, vec3(.33)) * 2.1, .4, 1.5), 1., shine) * mix(.6, 1.1, smoothstep(.15, .6, r.a)); float sh = sunAt(vW), wet = .25 + .5 * smoothstep(.5, .3, r.a); vec3 sp = vec3(0.), li = air6(vW, N) + SUNL * sh * max(dot(N, SUND), 0.) + lamps(vW, N, V, wet, sp); li *= mix(.6, 1., smoothstep(-.2, .25, dot(N, vec3(0., 1., 0.)) + .35));
        vec3 c = alb * li * 1.15 + air6(vW, reflect(-V, N)) * (.03 + .35 * pow(1. - max(dot(N, V), 0.), 5.)) * wet + sp * .3 + SUNL * sh * pow(max(dot(N, normalize(V + SUND)), 0.), 50.) * .06 * wet; vec3 R = reflect(-V, N); c += jade * vC.rgb * .1;
        // (eyes of amber: a dark rim, an iris that glows from within, a tall pupil, one wet glint)
        if (eye) { float pu = smoothstep(.95, .55, length(ey * vec2(2.7, 1.15))), ir = smoothstep(1.02, .86, er); vec3 k = mix(vec3(.02, .012, .008), vec3(.95, .46, .09) * (.035 + .07 * gn(vec2(atan(ey.y, ey.x) * 5., er * 3.)) + .03 * (1. - er) + .07 * uTalk), ir); k = mix(k, vec3(.006), pu); vec2 gl = ey - vec2(-.3, .38); c = mix(c, k + vec3(.8) * smoothstep(.2, .1, length(gl)) + air6(vW, R) * .12, smoothstep(1.15, 1.0, er)); }
        gl_FragColor = vec4(hazed(c, vW) * uEV, 1.);
        ${OUT_GLSL} }` }); }
  dispose() { this.root.removeFromParent(); for (const m of [this.body, this.face]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
export async function loadAluxes(tier: Tier, base: string, g: Grotto): Promise<Record<string, Alux>> {
  const { info, raw } = await unpack(`${base}grotto-alux.bin`), parts = (info as unknown as { parts: { name: string; n: number; neck: number }[] }).parts, geo: Record<string, THREE.BufferGeometry> = {};
  for (const { name, n } of parts) { const p = raw(name + "/p") as Uint8Array, no = raw(name + "/n") as Int8Array, c = raw(name + "/c") as Int8Array, lo = raw(name + "/ilo") as Uint8Array, hi = raw(name + "/ihi") as Uint16Array, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 4), X = new Uint16Array(lo.length);
    for (let k = 0; k < 3; k++) { let a = 0; for (let i = 0; i < n; i++) { const u = p[k * 2 * n + i] | (p[k * 2 * n + n + i] << 8); a += u & 1 ? -(u + 1) / 2 : u / 2; P[i * 3 + k] = a / 4000; } } for (let k = 0; k < 4; k++) { let a = 0; for (let i = 0; i < n; i++) { a += c[k * n + i]; C[i * 4 + k] = k < 3 ? a / 63 : (a / 63) ** 2; } } let A = 0, B = 0; for (let i = 0; i < n; i++) { A += no[i]; B += no[n + i]; let x = A / 63, z = B / 63; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const q = x; x = (1 - Math.abs(z)) * (q >= 0 ? 1 : -1); z = (1 - Math.abs(q)) * (z >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); N.set([x / l, y / l, z / l], i * 3); } for (let i = 0, h = 0; i < lo.length; i++) { const v = h - (lo[i] | (hi[i] << 8)); X[i] = v; if (v === h) h++; }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.BufferAttribute(P, 3)); G.setAttribute("normal", new THREE.BufferAttribute(N, 3)); G.setAttribute("aC", new THREE.BufferAttribute(C, 4)); G.setIndex(new THREE.BufferAttribute(X, 1)); geo[name] = G; }
  const out: Record<string, Alux> = {}; for (const a of ALUXES) { const k = a.gate, m = new THREE.MeshBasicMaterial(), neck = parts.find((p) => p.name === k + "-head")!.neck; out[a.npc] = new Alux(g, tier, !!a.sit, a.sit ? (a.seat ?? 0.74) + 0.05 : 0, (a.sit ? (a.seat ?? 0.74) + 0.05 : 0) + (k === "kin" ? 0.68 : 0.43), neck, new THREE.Mesh(geo[k + "-body"], m), new THREE.Mesh(geo[k + "-head"], m), cellAt(a.x, a.z)); } return out;
}
