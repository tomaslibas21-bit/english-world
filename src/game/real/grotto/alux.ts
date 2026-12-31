// The two small guardians of the grotto, Bram and Fern: figures of clay and moss (tools/real/grotto/alux.py) that turn
// their heads, breathe and nod while they speak, and whose amber eyes shine a little. Where they stand, and when they
// talk, is the game's business.
import * as THREE from "three";
import { FIGURE, KEEPERS } from "./plan";
import { thinner } from "../cast/ahead";
import { drawList, together } from "../cast/coarse";
import type { Tier } from "../materials";
import { unpack } from "./data";
import type { Grotto } from "./index";
import { NOISE3, OUT_GLSL, lightGlsl } from "./shade";
import { cellAt } from "./index";

export class Alux {
  readonly root = new THREE.Group(); private head = new THREE.Group(); private time = 0; private yaw = 0; private pitch = 0; private say = 0; private uTalk = { value: 0 }; private uBlink = { value: 0 }; private uLook = { value: new THREE.Vector2() }; private mats = false; private lift: number;
  constructor(private g: Grotto, private tier: Tier, readonly sits: boolean, seat: number, private eye: number, neck: number, private body: THREE.Mesh, private face: THREE.Mesh, readonly cell: number) { this.lift = seat; this.head.position.y = neck; face.position.y = -neck; this.head.add(face); this.root.add(body, this.head); this.root.visible = false; g.scene.add(this.root);
    // (phones: from some metres off fewer triangles, fewest in the water; the two had 34,000 even from the next hall, where they are as tall as a thumbnail)
    if (tier !== "pc") { for (const m of [body, face]) void thinner(tier, m.geometry, 0.0008, 0.002, 0.005).then((l) => { if (l) { const x = m.geometry.index!.array as Uint16Array; together(m.geometry, [x, ...l.map((q) => Uint16Array.from(q))] as unknown as Uint32Array[]); this.list(); } }); g.spare.push((on) => this.list(on ? 2 : 0)); } }
  /** The seated mesh has its origin at the rail. Both turn about their neck, below the eyes. */
  watchPoint(out: THREE.Vector3) {
    return this.head.localToWorld(out.set(0, this.eye - this.head.position.y, 0.1));
  }
  private far = 0; private list(least = 0) { for (const m of [this.body, this.face]) drawList(m.geometry, Math.max(least, this.far)); }
  update(dt: number, ch: { root: THREE.Object3D; talking?: number; mouthOpen?: number; lift?: number } | null, look: THREE.Vector3) {
    const c = this.g.cells[this.cell]; if (!ch || !c) { this.root.visible = false; return; } if (!this.mats) { this.mats = true; this.body.material = this.clay(c.room, false); this.face.material = this.clay(c.room, true); } this.root.visible = ch.root.visible; this.time += dt;
    const p = ch.root.position; this.root.position.set(p.x, p.y + this.lift + (ch.lift ?? 0), p.z); this.root.rotation.y = ch.root.rotation.y; const a = this.root.position, near = Math.hypot(look.x - a.x, look.z - a.z), turn = Math.atan2(look.x - a.x, look.z - a.z) - this.root.rotation.y, d = Math.atan2(Math.sin(turn), Math.cos(turn)), see = near < 7 && Math.abs(d) < 1.9, k = 1 - Math.exp(-dt * 3.2), t = this.time; const was = this.far; this.far = near > (was > 2 ? 17 : 18) ? 3 : near > (was > 1 ? 9.4 : 10) ? 2 : near > (was ? 4.6 : 5) ? 1 : 0; if (this.far !== was) this.list();
    this.yaw += ((see ? Math.max(-1.05, Math.min(1.05, d)) : Math.sin(t * 0.23) * 0.5) - this.yaw) * k; this.pitch += ((see ? -Math.max(-0.1, Math.min(0.82, Math.atan2(look.y - a.y - this.eye * this.root.scale.y, Math.max(0.6, near)))) : 0.05) - this.pitch) * k; const open = (ch.talking ?? 0) > 0 ? ch.mouthOpen ?? 0 : 0; this.say += (open - this.say) * (1 - Math.exp(-dt * 16)); this.uTalk.value = this.say;
    const bl = (t + (this.sits ? 1.7 : 0)) % 4.3; this.uBlink.value = bl < 0.16 ? Math.sin((bl / 0.16) * Math.PI) : 0; const gx = Math.max(-0.22, Math.min(0.22, (see ? d - this.yaw : 0) * 0.5)); this.uLook.value.set(gx + Math.sin(t * 0.7) * 0.03, -0.02);
    this.head.rotation.set(this.pitch + Math.sin(t * 7.3) * 0.02 * this.say + this.say * 0.05, this.yaw, Math.sin(t * 0.6) * 0.03 + Math.sin(t * 3.1) * 0.05 * this.say, "YXZ"); this.body.rotation.z = Math.sin(t * 0.6) * 0.012; this.body.scale.set(1, 1 + Math.sin(t * 1.5) * 0.004, 1);
  }
  private clay(room: Record<string, THREE.IUniform>, face: boolean) { const S = this.g.shared, B = this.g.books; return new THREE.ShaderMaterial({ uniforms: { ...S, ...room, uRel: { value: B.rel }, uCol: { value: B.col }, uTalk: this.uTalk, uBlink: this.uBlink, uLook: this.uLook, uFace: { value: face ? 1 : 0 }, uBrow: { value: this.sits ? 0.62 : 0.85 }, uLips: { value: this.sits ? 1 : 0.5 }, uGirl: { value: this.sits ? 1 : 0 }, uEye: { value: this.sits ? new THREE.Vector4(0.046, 0.433, 0.0262, 0.0212) : new THREE.Vector4(0.046, 0.683, 0.0250, 0.0200) } } as unknown as Record<string, THREE.IUniform>,
    vertexShader: "attribute vec4 aC; varying vec3 vW, vN, vO, vM; varying vec4 vC; flat varying float vKd; void main(){ vKd = floor(sqrt(aC.a) * 6.67 + .5); vC = aC; vC.rgb *= vC.rgb; vO = position; vM = normal; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader: `precision highp sampler2DArray; varying vec3 vW, vN, vO, vM; varying vec4 vC; flat varying float vKd; uniform sampler2DArray uRel, uCol; uniform float uEV, uTalk; uniform vec4 uEye; uniform float uFace, uBrow, uLips, uBlink, uGirl; uniform vec2 uLook; ${NOISE3} ${lightGlsl(this.tier === "pc" ? 8 : 4)}
      void main(){ vec3 a = abs(vM), p = vO * 2.6; bool x = a.x > a.y && a.x > a.z, y = !x && a.y > a.z; vec2 u = x ? p.zy : y ? p.xz : p.xy; float shine = 0., kind = vKd; vec3 f0 = vO - vec3(0., uEye.y - .010, 0.); bool front = uFace > .5 && f0.z > .055 && abs(f0.x) < .1 && abs(f0.y) < .1; vec4 r = texture(uRel, vec3(u, 0.)); vec3 g = texture(uCol, vec3(u, 0.)).rgb; vec2 q = (r.xy * 2. - 1.) * (1. - shine) * (uFace > .5 && kind < .5 ? .10 : .30); vec3 e = x ? vec3(0., q.y, q.x) : y ? vec3(q.x, 0., q.y) : vec3(q.x, q.y, 0.); vec3 N = normalize(normalize(vN) + e), V = normalize(cameraPosition - vW);
        vec3 alb = vC.rgb * mix(1., clamp(.35 + dot(g * g, vec3(.33)) * 2.1, .4, 1.5) * mix(.6, 1.1, smoothstep(.15, .6, r.a)), kind < .5 ? .22 : .6); /* (skin is clean clay, not old rock) */
        // (what each part is made of: plaited straw, woven cloth, hair combed with a comb of wood)
        if (kind > 1.5 && kind < 3.2) { float R=length(vO.xz), an=R>0.?atan(vO.x,vO.z):0., w=sin(R*700. + vO.y * 500.), v = sin(an * 120. + floor(R * 111.4 + vO.y * 79.6) * 3.1416); alb *= .72 + .20 * w * v + .22 * max(w, v); N = normalize(N + vec3(vO.x, 0., vO.z) / max(R, .01) * w * .14); }
        else if (kind > 3.2 && kind < 4.3) alb *= .84 + .10 * sin(vO.x * 1500. + vO.z * 900.) + .10 * sin(vO.y * 1500.); else if (kind > 4.3) { float h = gn(vec2(atan(vO.x, vO.z + .02) * 60., vO.y * 14.)); alb *= .45 + 1.3 * h * h; }
        float groove = 0., eyeOn = 0.; vec2 ey = vec2(0.); if (front) { vec2 p2 = f0.xy; float ax = abs(p2.x);
          // brows, in soot paint; the mouth, cut with a thin tool, that opens when he speaks; ochre dots on the cheeks
          float bx = (ax - uEye.x) / .029, by = p2.y - .0505 + .0085 * bx * bx, bw = .0056 * (1. - .55 * clamp(bx, -1., 1.)) * uBrow; float brow = smoothstep(-bw,-(bw-.0025),-abs(by)) * step(abs(bx), 1.05); alb = mix(alb, vec3(.028, .020, .015), brow * (.75 + .25 * gn(p2 * 900.)));
          alb = mix(alb, alb * vec3(1.16, .74, .66), .55 * exp(-dot(vec2(ax - .064, p2.y + .026), vec2(ax - .064, p2.y + .026)) / .00034)); /* (warm cheeks) */ float my = p2.y + .0525 - ax * ax * 9.5, mw = smoothstep(-.04,-.034,-ax), op = uTalk * .017 * smoothstep(-.034,0.,-ax); groove = smoothstep(-(.0022+op),-(.0008+op),-abs(my+op*.5)) * mw; float lips = smoothstep(-.011,-.006,-abs(my+.001)) * smoothstep(-.034, -.022, -ax); alb = mix(alb, alb * vec3(1.05, .62, .52), lips * uLips); alb *= 1. - .93 * groove;
          for (int i = 0; i < 3; i++) { float s = smoothstep(-.0042,-.0028,-length(vec2(ax-.060-float(i)*.012,p2.y+.020+float(i)*float(i)*.003))); alb = mix(alb, vec3(.62, .40, .13), s * .8 * step(.35, gn(p2 * 300.))); }
          ey = vec2(ax - uEye.x, p2.y - .010) / uEye.zw; float lid = .84 - .56 * ey.x * ey.x - .9 * uBlink * 1.9, low = -.70 + .50 * ey.x * ey.x; eyeOn = smoothstep(-1.08,-.98,-abs(ey.x)) * smoothstep(-.06, .02, lid - ey.y) * smoothstep(-.06, .02, ey.y - low); float dy=(ey.y-lid)*9., line=exp(-dy*dy*mix(1., .45, uGirl)) * step(abs(ey.x), 1.1); alb *= 1. - .85 * line; float wing = uGirl * smoothstep(-.0046, -.0016, -abs(p2.y - .010 - uEye.w * .42 - (ax - uEye.x - uEye.z * .86) * .62)) * step(uEye.x + uEye.z * .80, ax) * step(ax, uEye.x + uEye.z * 1.26); alb *= 1. - .9 * wing; } /* (her lashes) */
        float sh = sunAt(vW), wet = .25 + .5 * smoothstep(-.5,-.3,-r.a); vec3 sp = vec3(0.), li = air6(vW, N) + SUNL * sh * max(dot(N, SUND), 0.) + lamps(vW, N, V, wet, sp); li *= mix(.6, 1., smoothstep(-.2, .25, dot(N, vec3(0., 1., 0.)) + .35));
        vec3 R = reflect(-V, N), c = alb * li * 1.15 + air6(vW, R) * (.03 + .35 * pow(1.-clamp(dot(N,V),0.,1.),5.)) * wet + sp * .3 + SUNL * sh * pow(max(dot(N, normalize(V + SUND)), 0.), 50.) * .06 * wet; if (kind > .5 && kind < 1.5) c += vec3(.10, .42, .30) * .07;
        // (large warm eyes, brown as honey: a dark rim, light that gathers low in the iris, a wide pupil, two wet glints)
        if (eyeOn > 0.) { vec2 e2 = ey * vec2(uEye.z / uEye.w, 1.) - uLook * vec2(sign(vO.x), 1.); float q2 = length(e2), ir = smoothstep(-.90,-.82,-q2), pu = smoothstep(-.46,-.38,-q2); vec3 lit = li * .75 + .035; vec3 k = vec3(.66, .60, .52) * (.62 + .38 * smoothstep(-1.,-.2,-abs(ey.x))) * lit; float low2 = (1. - smoothstep(-.75, .35, e2.y)); vec3 am = mix(vec3(.115, .046, .016), vec3(.46, .215, .062), low2 * smoothstep(.30, .62, q2)) * (.85 + .3 * gn(vec2(q2>0.?atan(e2.y,e2.x)*5.:0.,q2*3.))) * (lit * 1.35 + .02) * mix(.35, 1., smoothstep(-.88, -.68, -q2)); k = mix(k, am, ir); k = mix(k, vec3(.006, .004, .003), pu); k += (vec3(.85) + air6(vW, R) * 1.6) * (smoothstep(-.20,-.13,-length(e2-vec2(-.26,.34))) + .45 * smoothstep(-.10,-.05,-length(e2-vec2(.24,-.30)))) * .55; k *= .50 + .50 * smoothstep(-.80,-.15,-ey.y); c = mix(c, k, eyeOn); }
        gl_FragColor = vec4(hazed(c, vW) * uEV, 1.);
        ${OUT_GLSL} }` }); }
  dispose() { this.root.removeFromParent(); for (const m of [this.body, this.face]) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }
}
export async function loadAluxes(tier: Tier, base: string, g: Grotto): Promise<Record<string, Alux>> {
  const { info, raw } = await unpack(`${base}grotto-alux.bin`), parts = (info as unknown as { parts: { name: string; n: number; neck: number }[] }).parts, geo: Record<string, THREE.BufferGeometry> = {};
  for (const { name, n } of parts) { const p = raw(name + "/p") as Uint8Array, no = raw(name + "/n") as Int8Array, c = raw(name + "/c") as Int8Array, lo = raw(name + "/ilo") as Uint8Array, hi = raw(name + "/ihi") as Uint16Array, P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 4), X = new Uint16Array(lo.length);
    for (let k = 0; k < 3; k++) { let a = 0; for (let i = 0; i < n; i++) { const u = p[k * 2 * n + i] | (p[k * 2 * n + n + i] << 8); a += u & 1 ? -(u + 1) / 2 : u / 2; P[i * 3 + k] = a / 4000; } } for (let k = 0; k < 4; k++) { let a = 0; for (let i = 0; i < n; i++) { a += c[k * n + i]; C[i * 4 + k] = k < 3 ? a / 63 : (a / 63) ** 2; } } let A = 0, B = 0; for (let i = 0; i < n; i++) { A += no[i]; B += no[n + i]; let x = A / 63, z = B / 63; const y = 1 - Math.abs(x) - Math.abs(z); if (y < 0) { const q = x; x = (1 - Math.abs(z)) * (q >= 0 ? 1 : -1); z = (1 - Math.abs(q)) * (z >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); N.set([x / l, y / l, z / l], i * 3); } for (let i = 0, h = 0; i < lo.length; i++) { const v = h - (lo[i] | (hi[i] << 8)); X[i] = v; if (v === h) h++; }
    const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.BufferAttribute(P, 3)); G.setAttribute("normal", new THREE.BufferAttribute(N, 3)); G.setAttribute("aC", new THREE.BufferAttribute(C, 4)); G.setIndex(new THREE.BufferAttribute(X, 1)); geo[name] = G; }
  const out: Record<string, Alux> = {};
  for (const a of KEEPERS) {
    const k = FIGURE[a.gate], m = new THREE.MeshBasicMaterial(), neck = parts.find((p) => p.name === k + "-head")!.neck;
    const body = geo[k + "-body"], head = geo[k + "-head"];
    // Measure from toes to crown, including Fern's legs below the rail. Leave the local
    // coordinates alone: the facial shader and the neck pivot use the original units.
    body.computeBoundingBox(); head.computeBoundingBox();
    const scale = (a.sit ? 0.50 : 0.52) / (head.boundingBox!.max.y - body.boundingBox!.min.y);
    const seat = a.sit ? (a.seat ?? 0.74) + 0.05 : -body.boundingBox!.min.y * scale;
    const actor = new Alux(g, tier, !!a.sit, seat, a.sit ? 0.435 : 0.685, neck,
      new THREE.Mesh(body, m), new THREE.Mesh(head, m), cellAt(a.x, a.z));
    actor.root.scale.setScalar(scale);
    out[a.npc] = actor;
  }
  return out;
}
