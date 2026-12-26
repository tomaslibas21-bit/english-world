// What a match of billiards needs beside the room's own table: balls that roll, shine and mirror each other, their shade on the
// cloth, two cues, chalk, the long rest, and the lines and rings that tell where one aims. All sizes are the game's own
// (billiards/physics.ts), so a ball touches a cushion or drops into a pocket exactly where it does there.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import { HALF_LENGTH as B, HALF_WIDTH as A, POCKETS, RADIUS as R, type Ball, type Pocket, type Point } from "../../billiards/physics";
import { BALL_COLORS, FELT_Y as Y } from "../../billiards/table";
import type { Tier } from "../materials";
import { hex, mul, type RGB } from "../rooms/set";
import type { V3 as P3 } from "../kit";
import type { Things, Kit } from "./things";
import { glance } from "../glance";

/** The lamp over the table (rooms/billiards.ts): three bulbs in a row; how high the rails are over the cloth, how wide they lie. */
export const LAMPS = EDITION.id === "es"
  ? [-0.43, 0, 0.43].map((x) => new THREE.Vector3(x, 2.445, -0.12))
  : [-0.5, 0, 0.5].map((x) => new THREE.Vector3(x, 2, -0.82));
export const RAIL = 0.0455, WIDE = 0.115;
/** The cues are drawn with their tip at 0, 0, 0 and their butt at z = -CUE. */
export const CUE = 1.45;
const SIX = Object.values(POCKETS), BALLS = 10; /** arms, back and head of whoever leans over the table; on computers the fingers of the hand on the cloth too */ const caps = (pc: boolean) => (pc ? 12 : 8);

// ---- light and shade at the table, for everything that lies on it: worked out for each point from the lamps, the balls and whoever leans over it
const LIGHT = (pc: boolean) => `
uniform vec4 uBall[${BALLS}]; uniform vec4 uCapA[${caps(pc)}], uCapB[${caps(pc)}]; uniform vec3 uLamp[3];
// how much of a lamp (a bright spot of radius s at l) is seen from p past a ball
float past(vec3 p, vec3 dir, float D, vec4 b, float s){ if (b.w <= 0.) return 1.; vec3 o = b.xyz - p; float t = dot(o, dir); if (t <= 0. || t > D) return 1.; float h = sqrt(max(0., dot(o, o) - t * t)), w = s * t / D + .0012; return 1. - min(1., b.w * b.w / (w * w)) * (1. - smoothstep(b.w - w, b.w + w, h)); }
// … past an arm, a cue, a body: a rounded bar from a to b (w: how thick at each end)
float bar(vec3 p, vec3 dir, float D, vec4 a, vec4 b, float s){ if (a.w <= 0.) return 1.; vec3 u = b.xyz - a.xyz, r = p - a.xyz; float k = dot(u, u), c = dot(u, dir), f = dot(u, r), g = dot(dir, r), q = k - c * c, m = q > 1e-7 ? clamp((f - c * g) / q, 0., 1.) : 0.; vec3 o = a.xyz + u * m - p; float t = dot(o, dir); if (t <= 0. || t > D) return 1.; float h = sqrt(max(0., dot(o, o) - t * t)), e = mix(a.w, b.w, m), w = s * t / D + .0012; return 1. - min(1., e / w) * (1. - smoothstep(e - w, e + w, h)); }
float near(vec3 p, vec4 a, vec4 b){ vec3 u = b.xyz - a.xyz, r = p - a.xyz; float m = clamp(dot(r, u) / max(dot(u, u), 1e-6), 0., 1.), e = mix(a.w, b.w, m); vec3 o = a.xyz + u * m - p; float d = max(length(o), e); return 1. - max(0., o.y / d) * min(1., e / d) * ${pc ? ".62" : ".6"}; }`;

export interface Shade { uBall: { value: THREE.Vector4[] }; uCapA: { value: THREE.Vector4[] }; uCapB: { value: THREE.Vector4[] }; uLamp: { value: THREE.Vector3[] } }
export const makeShade = (tier: Tier, CAPS = caps(tier === "pc")): Shade => ({ uBall: { value: Array.from({ length: BALLS }, () => new THREE.Vector4()) }, uCapA: { value: Array.from({ length: CAPS }, () => new THREE.Vector4()) }, uCapB: { value: Array.from({ length: CAPS }, () => new THREE.Vector4()) }, uLamp: { value: LAMPS } });
/** The shade that balls, cue, hands and players throw on the cloth and on the rails (their own light is baked): laid over both, it only darkens. */
export function shadeOnTable(U: Shade, tier: Tier): THREE.Group {
  const pc = tier === "pc", g = new THREE.Group(), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { ...(U as unknown as Record<string, THREE.IUniform>) },
    vertexShader: "varying vec3 vP; void main(){ vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }",
    fragmentShader: `varying vec3 vP; ${LIGHT(pc)} float ch(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float cn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ch(i), ch(i + vec2(1., 0.)), f.x), mix(ch(i + vec2(0., 1.)), ch(i + vec2(1., 1.)), f.x), f.y); }
      void main(){ vec3 p = vP; float all = .30, left = .30; { float o = 1.; for (int i = 0; i < ${BALLS}; i++) { vec4 b = uBall[i]; if (b.w <= 0.) continue; vec3 d = b.xyz - p; float q = dot(d, d); if (q < .04) o *= 1. - max(0., d.y) / sqrt(q) * min(1., b.w * b.w / q) * .96; } for (int i = 0; i < ${caps(pc)}; i++) if (uCapA[i].w > 0.) o *= near(p, uCapA[i], uCapB[i]); left *= o; }
        ${pc ? "for (int l = 0; l < 3; l++) { vec3 d = uLamp[l] - p; float s = .085;" : "{ vec3 d = uLamp[1] - p; float s = .26;"} float D = length(d); d /= D; float e = d.y / (D * D) * ${pc ? ".5" : "1.5"}, k = 1.; for (int i = 0; i < ${BALLS}; i++) k *= past(p, d, D, uBall[i], s); for (int i = 0; i < ${caps(pc)}; i++) k *= bar(p, d, D, uCapA[i], uCapB[i], s); all += e; left += e * k; }
        float f = left / all; vec3 c = mix(vec3(f), vec3(1.), .04) * mix(vec3(.90, 1.0, .97), vec3(1.), f);
        // (the cloth: brightest under the lamp, its nap brushed towards the far end, a little worn where the balls stand)
        if (vP.y < ${(Y + 0.01).toFixed(3)}) { vec2 q = vP.xz, a = (q - uLamp[1].xz) * vec2(.8, 1.); float l = 1. / (1. + dot(a, a) * .16), n = cn(q * vec2(9., 2.4)) * .6 + cn(q * vec2(31., 11.)) * .4, fib = cn(q * vec2(900., 260.)) - .5, near2 = smoothstep(-2.6,-.5,-distance(cameraPosition,vP)); c *= mix(.74, 1., l) * (.955 + .045 * n) * (1. + fib * .16 * near2); }
        #if defined( TONE_MAPPING )
        c = pow(c, vec3(.52)); // (where the picture has its curve already)
        #endif
        gl_FragColor = vec4(c, 1.); }` });
  m.name = "table-shade"; const add = (o: THREE.BufferGeometry, y: number) => { o.rotateX(-Math.PI / 2); const q = new THREE.Mesh(o, m); q.position.y = y; q.renderOrder = -1; q.name = "table-shade"; q.matrixAutoUpdate = false; q.updateMatrix(); g.add(q); };
  // (the cloth without its six holes, the frame round it)
  const bed = new THREE.Shape(), e = 0.0; bed.moveTo(-A - e, -B - e); bed.lineTo(A + e, -B - e); bed.lineTo(A + e, B + e); bed.lineTo(-A - e, B + e); add(new THREE.ShapeGeometry(bed), Y + 0.0007); const frame = new THREE.Shape(), X = A + WIDE - 0.012, Z = B + WIDE - 0.012; frame.moveTo(-X, -Z); frame.lineTo(X, -Z); frame.lineTo(X, Z); frame.lineTo(-X, Z); const hole = new THREE.Path(), a = A + 0.041, b = B + 0.041; hole.moveTo(-a, -b); hole.lineTo(-a, b); hole.lineTo(a, b); hole.lineTo(a, -b); frame.holes.push(hole); add(new THREE.ShapeGeometry(frame), Y + RAIL + 0.0011); return g;
}

/** The floor round the table while one aims: it lies in the shade beyond the lamps, its colours stay full, so that the cloth is what one sees. (The table stands before it.) */
export function calmFloor(): { mesh: THREE.Mesh; k: { value: number } } {
  const k = { value: 0 }, m = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.0).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { uK: k }, vertexShader: "varying vec2 vU; void main(){ vU = uv - .5; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 vU; uniform float uK; void main(){ float d = max(abs(vU.x), abs(vU.y)); vec2 p = abs(vU * vec2(9.6, 9.)); float rug = smoothstep(-.04,.04,-max(p.x-2.3,p.y-2.55)); vec3 c = mix(vec3(.50, .47, .45), vec3(.80, .78, .75), rug); c = mix(vec3(1.), c, uK * smoothstep(-.5, -.42, -d));\n#if defined( TONE_MAPPING )\nc = pow(c, vec3(.52));\n#endif\ngl_FragColor = vec4(c, 1.);\n}" })); m.position.y = 0.0118; m.renderOrder = -2; m.visible = false; m.name = "calm-floor"; return { mesh: m, k };
}

// ---- the balls
/** Sixteen small pictures of numbers. */
function numbers(pc: boolean) { const n = pc ? 256 : 128, c = document.createElement("canvas"); c.width = c.height = n * 4; const x = c.getContext("2d")!; x.fillStyle = "#000"; x.fillRect(0, 0, n * 4, n * 4); x.fillStyle = "#fff"; x.textAlign = "center"; x.textBaseline = "alphabetic"; for (let i = 1; i < 16; i++) { const t = String(i), X = (i % 4) * n + n / 2, Y0 = Math.floor(i / 4) * n + n / 2, size = n * (i < 10 ? 0.86 : 0.70); x.font = `700 ${size}px "Helvetica Neue", Arial, sans-serif`; const m = x.measureText(t); x.save(); x.translate(X, Y0 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); if (i > 9) x.scale(0.92, 1); x.fillText(t, 0, 0); if (i === 6 || i === 9) x.fillRect(-size * 0.22, size * 0.09, size * 0.44, size * 0.065); x.restore(); } const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.flipY = false; return t; }
const LINEAR = BALL_COLORS.map((c) => { const q = new THREE.Color(c); return new THREE.Vector3(q.r, q.g, q.b); }), v0 = new THREE.Vector3(), v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), q0 = new THREE.Quaternion(), m4 = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), ray = new THREE.Ray();
interface One { id: number; q: THREE.Quaternion; p: THREE.Vector3; at: Point; pocket: Pocket | null; fall: number; from: THREE.Vector3; deep: number; seen: boolean }
export class Balls {
  readonly mesh: THREE.InstancedMesh; private all: One[] = []; private m: THREE.ShaderMaterial; private ids: THREE.InstancedBufferAttribute; private sheet: THREE.Texture; private cube: THREE.WebGLCubeRenderTarget | null = null; private col = Array.from({ length: BALLS }, () => new THREE.Vector4()); private from = new THREE.Vector3(0, 0.98, -0.1);
  constructor(private U: Shade, private tier: Tier, box: { lo: THREE.Vector3; hi: THREE.Vector3 }, eye: THREE.Vector3) {
    const pc = tier === "pc", g = new THREE.SphereGeometry(R, pc ? 36 : 24, pc ? 24 : 16); this.sheet = numbers(pc); this.eye = eye;
    this.m = new THREE.ShaderMaterial({ uniforms: { ...(U as unknown as Record<string, THREE.IUniform>), uNum: { value: this.sheet }, uRoom: { value: null }, uFrom: { value: this.from }, uLo: { value: box.lo }, uHi: { value: box.hi }, uCol: { value: this.col }, uA: { value: 1 } },
      vertexShader: "attribute float aId; varying vec3 vP, vN, vL, vC; varying float vId; flat varying int vI; void main(){ mat4 M = modelMatrix * instanceMatrix; vec4 p = M * vec4(position, 1.); vP = p.xyz; vL = position / " + R.toFixed(4) + "; vN = mat3(M) * vL; vC = M[3].xyz; vId = aId; vI = gl_InstanceID; gl_Position = projectionMatrix * viewMatrix * p; }",
      fragmentShader: `varying vec3 vP, vN, vL, vC; varying float vId; flat varying int vI; ${LIGHT(pc)} uniform sampler2D uNum; uniform samplerCube uRoom; uniform vec3 uFrom, uLo, uHi; uniform vec4 uCol[${BALLS}]; uniform float uA;
        const float R = ${R.toFixed(4)}, Y = ${Y.toFixed(3)};
        // the ball's own colours, worked out on the ball itself: sharp from anywhere
        vec3 paint(vec3 n, vec4 col, float id){ float e = fwidth(n.y) + fwidth(n.x) * .5 + 1e-4; const vec3 I = vec3(.80, .755, .62); vec3 c = col.rgb; if (id > 8.5) c = mix(col.rgb, I, smoothstep(-e, e, abs(n.y) - .56)); if (id < .5) { vec3 a = abs(n); float d = max(a.x, max(a.y, a.z)); return mix(I * 1.02, vec3(.50, .035, .03), smoothstep(-e * .4, e * .4, d - .9915)); }
          vec2 u; float d; if (abs(n.x) > abs(n.z)) { d = abs(n.x); u = vec2(-n.z * sign(n.x), n.y); } else { d = abs(n.z); u = vec2(n.x * sign(n.z), n.y); } float r=length(u); vec2 t=u/.70+.5, uv=vec2(t.x,1.-t.y)*.25, dx=dFdx(uv), dy=dFdy(uv); if(d>.7 && r<.46){ c=mix(I*1.04,c,smoothstep(-e,e,r-.375)); if(r<.37){ float i=floor(id+.5); vec2 cell=vec2(mod(i,4.),floor(i/4.)); float k=textureGrad(uNum,cell*.25+uv,dx,dy).r; c=mix(c,vec3(.012),smoothstep(.3,.7,k)); } } return c; }
        // the room as a ball mirrors it: caught in one picture from the middle of the table, looked up from where the ball lies
        vec3 seen(vec3 p, vec3 d, float lod, vec3 own){ vec3 h; float k = 1.; if (d.y < 0. && p.y > Y) { h = p + d * ((Y + .001 - p.y) / d.y); if (abs(h.x) < ${(A + WIDE).toFixed(3)} && abs(h.z) < ${(B + WIDE).toFixed(3)}) { float q = length(h.xz - own.xz) / R; k = mix(.12, 1., smoothstep(.15, 1.9, q)); for (int i = 0; i < ${BALLS}; i++) { vec4 b = uBall[i]; if (b.w > 0.) k *= mix(.35, 1., smoothstep(.3, 1.7, length(h.xz - b.xz) / R)); } return textureLod(uRoom, h - uFrom, lod).rgb * k; } }
          else if (d.y > 0.) { h=p+d*((uLamp[1].y-p.y)/d.y); if (abs(h.x)<.8 && abs(h.z-uLamp[1].z)<.3) return min(textureLod(uRoom, h - uFrom, lod).rgb, vec3(9.)); }
          vec3 s = (mix(uLo, uHi, step(0., d)) - p) / (d + sign(d) * 1e-5 + 1e-7); h = p + d * max(0., min(s.x, min(s.y, s.z))); return min(textureLod(uRoom, h - uFrom, lod).rgb, vec3(9.)); }
        void main(){ vec3 n = normalize(vN), v = normalize(cameraPosition - vP), alb = paint(normalize(vL), uCol[vI], vId); float nv=clamp(dot(n,v),1e-3,1.); vec3 lit = vec3(0.);
          // ---- lamps, sky of the room, green light from the cloth
          ${pc ? "for (int l = 0; l < 3; l++) { vec3 d = uLamp[l] - vP; float s = .085, w = 1.;" : "{ vec3 d = uLamp[1] - vP; float s = .24, w = 3.;"} float D = length(d); d /= D; float e = max(0., (dot(n, d) + .06) / 1.06); if (e > 0.) { float k = 1.; for (int i = 0; i < ${BALLS}; i++) if (i != vI) k *= past(vP, d, D, uBall[i], s); for (int i = 0; i < ${caps(pc)}; i++) k *= bar(vP, d, D, uCapA[i], uCapB[i], s); lit += vec3(1., .86, .66) * e * k * w * .62 / (D * D); } }
          float ao = 1.; for (int i = 0; i < ${BALLS}; i++) { vec4 b = uBall[i]; if (i == vI || b.w <= 0.) continue; vec3 d = b.xyz - vP; float q = dot(d, d); ao *= 1. - .8 * max(0., dot(n, d) / sqrt(q)) * min(1., b.w * b.w / q); } for (int i = 0; i < ${caps(pc)}; i++) if (uCapA[i].w > 0.) ao *= mix(1., near(vP, uCapA[i], uCapB[i]), .7);
          float up = n.y * .5 + .5, low = smoothstep(-1., .25, n.y); lit += (mix(vec3(.030, .075, .045) * (.25 + .75 * low), vec3(.21, .19, .16), up) + vec3(.05, .042, .03) * max(0., n.z)) * ao * (.35 + .65 * low);
          float down = clamp((vP.y - Y + .10) / .11, 0., 1.); if (vC.y < Y + .02) lit *= down * down * .9 + .02;
          // ---- the polish
          vec3 d = reflect(-v, n); vec3 fd=fwidth(d); float lod=clamp(log2(max(1.,max(fd.x,max(fd.y,fd.z))*${pc ? "512." : "256."}*.55)), ${pc ? ".6" : ".3"}, 6.), F = .045 + .80 * pow(1. - nv, 5.); vec3 mir = vec3(0.); float T = 9.; int hit = -1;
          for (int i = 0; i < ${BALLS}; i++) { vec4 b = uBall[i]; if (i == vI || b.w <= 0.) continue; vec3 o = b.xyz - vP; float t = dot(o, d), h = dot(o, o) - t * t; if (t > 0. && h < R * R) { t -= sqrt(R * R - h); if (t < T) { T = t; hit = i; } } }
          if (hit >= 0) { vec3 hp = vP + d * T, hn = normalize(hp - uBall[hit].xyz); vec3 c = mix(uCol[hit].rgb, vec3(.78, .73, .6), uCol[hit].w * .5); mir = c * (mix(.05, .23, hn.y * .5 + .5) + .30 * max(0., dot(hn, normalize(uLamp[1] - hp)))); float g = 1. - max(0., -dot(hn, d)); mir += seen(hp, reflect(d, hn), lod + 1.5, uBall[hit].xyz) * (.045 + .8 * g * g * g * g * g); }
          else mir = seen(vP, d, lod, vC);
          if (vC.y < Y + .02) mir *= down * down; vec3 c = alb * lit * (1. - F) + mir * F * mix(1., ao, .5); gl_FragColor = vec4(c, uA);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
    this.m.name = "billiard-ball"; this.mesh = new THREE.InstancedMesh(g, this.m, BALLS); this.mesh.name = "billiard-balls"; this.mesh.frustumCulled = false; this.ids = new THREE.InstancedBufferAttribute(new Float32Array(BALLS), 1); g.setAttribute("aId", this.ids); this.mesh.count = 0;
    // (a ball somebody leans in front of is seen through them, faintly: one has to know where it lies)
    const x = new THREE.ShaderMaterial({ vertexShader: this.m.vertexShader, fragmentShader: this.m.fragmentShader, transparent: true, depthWrite: false, depthFunc: THREE.GreaterDepth, uniforms: { ...this.m.uniforms, uA: { value: 0.72 } } }); x.name = "billiard-ball-behind"; this.behind = new THREE.InstancedMesh(g, x, BALLS); this.behind.name = "billiard-balls-behind"; this.behind.frustumCulled = false; this.behind.renderOrder = 7; this.behind.count = 0;
  }
  readonly behind: THREE.InstancedMesh;
  /** Which balls are hidden from `eye` by whoever leans over the table. */
  hidden(eye: THREE.Vector3) {
    let any = false; const a = this.U.uCapA.value, b = this.U.uCapB.value; this.all.forEach((o, i) => { let on = false; if (o.seen && !o.pocket) for (const j of [1, 3, 5, 6, 7]) { if (a[j].w <= 0) continue; ray.origin.copy(eye); ray.direction.copy(o.p).sub(eye).normalize(); const far = eye.distanceTo(o.p); v1.set(a[j].x, a[j].y, a[j].z); v2.set(b[j].x, b[j].y, b[j].z); const d = Math.sqrt(ray.distanceSqToSegment(v1, v2, v0)); if (v0.distanceTo(eye) < far - 0.05 && d < Math.max(a[j].w, b[j].w) + R * 0.6) { on = true; break; } } if (on) { any = true; this.mesh.getMatrixAt(i, m4); } else m4.makeScale(0, 0, 0); this.behind.setMatrixAt(i, m4); }); this.behind.count = any ? this.all.length : 0; this.behind.visible = any; this.behind.instanceMatrix.needsUpdate = true;
  }
  private eye: THREE.Vector3;
  /** The room as the balls see it, without anybody in it (`hide`: what is left out meanwhile). */
  mirror(r: THREE.WebGLRenderer, scene: THREE.Scene, hide: THREE.Object3D[]) {
    const was = hide.map((o) => o.visible), tone = r.toneMapping, t = r.getRenderTarget(), on = r.shadowMap.enabled, type = r.shadowMap.type; for (const o of hide) o.visible = false; this.cube ??= new THREE.WebGLCubeRenderTarget(this.tier === "pc" ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); const c = new THREE.CubeCamera(0.03, 40, this.cube); c.position.copy(this.from); scene.add(c); r.toneMapping = THREE.NoToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; try { /* (phones: with one plain drawing for everything; the room's own would all be made anew for this, 12 s on a new one) */ if (this.tier === "pc") c.update(r, scene); else glance(r, scene, c, (o) => /^real-view-/.test((o.material as THREE.Material).name)); } finally { scene.remove(c); r.toneMapping = tone; r.shadowMap.enabled = on; r.shadowMap.type = type; r.setRenderTarget(t); hide.forEach((o, i) => (o.visible = was[i])); }
    // (three.js turns the picture's x round, as in its own reflections)
    this.m.uniforms.uRoom.value = this.cube.texture;
  }
  /** Lays ball `b` down with a number towards the player, a little askew as balls lie. */
  private lay(o: One, p: Point) { const j = Math.sin(o.id * 91.7 + p.x * 130 + p.z * 57) * 43758.5, r1 = j - Math.floor(j), r2 = (r1 * 7.13) % 1, r3 = (r1 * 31.7) % 1; o.p.set(p.x, Y + R, p.z); v2.copy(this.eye).sub(o.p).normalize(); v0.set(0, 1, 0).cross(v2).normalize(); v1.crossVectors(v2, v0); m4.makeBasis(v0, v1, v2); o.q.setFromRotationMatrix(m4); q0.setFromAxisAngle(v2, (r1 - 0.5) * 0.9); o.q.premultiply(q0); q0.setFromAxisAngle(v0, (r2 - 0.5) * 0.5); o.q.premultiply(q0); q0.setFromAxisAngle(v1, (r3 - 0.5) * 0.5); o.q.premultiply(q0); }
  /** A new rack, or the same balls a moment later: they roll by as much as they moved. */
  update(balls: readonly Ball[], dt: number) {
    const N = Math.min(BALLS, balls.length); if (this.all.length !== N || this.all.some((o, i) => o.id !== balls[i].id)) { this.all = balls.slice(0, N).map((b) => { const o: One = { id: b.id, q: new THREE.Quaternion(), p: new THREE.Vector3(), at: { x: b.x, z: b.z }, pocket: null, fall: 0, from: new THREE.Vector3(), deep: 0, seen: true }; this.lay(o, b); if (b.pocket) { o.pocket = b.pocket; o.fall = 1; } return o; }); }
    this.all.forEach((o, i) => { const b = balls[i];
      if (b.pocket) {
        // over the edge, down, and to rest in the leather; a third one in the same pocket is taken out
        const c = POCKETS[b.pocket]; if (!o.pocket || o.pocket !== b.pocket) { o.pocket = b.pocket; o.from.set(o.at.x, Y + R, o.at.z); if (o.fall < 1) o.fall = 0; o.deep = 0; } o.deep = this.all.filter((q) => q !== o && q.pocket === b.pocket && (q.fall > o.fall || (q.fall === o.fall && q.id < o.id))).length; o.seen = o.deep < 2; o.fall = Math.min(1, o.fall + dt / 0.34); const u = o.fall, k = Math.min(1, u * 1.5), low = Y - 0.13 + 0.006 + R + (o.deep ? 0.040 : 0), y0 = Y + R, side = o.deep ? 0.018 : 0.012, a = o.id * 2.4, x = c.x + Math.cos(a) * side, z = c.z + Math.sin(a) * side; v0.set(o.from.x + (x - o.from.x) * k, y0 + (low - y0) * u * u, o.from.z + (z - o.from.z) * k); const w = Math.hypot(v0.x - o.p.x, v0.z - o.p.z); if (w > 1e-5) { q0.setFromAxisAngle(v1.set(v0.z - o.p.z, 0, -(v0.x - o.p.x)).normalize(), w / R); o.q.premultiply(q0); } o.p.copy(v0); o.at = { x: b.x, z: b.z };
      } else {
        const dx = b.x - o.at.x, dz = b.z - o.at.z, l = Math.hypot(dx, dz); if (o.pocket || l > 0.5) { o.pocket = null; o.fall = 0; this.lay(o, b); } else if (l > 1e-7) { q0.setFromAxisAngle(v1.set(dz, 0, -dx).normalize(), l / R); o.q.premultiply(q0).normalize(); } o.at = { x: b.x, z: b.z }; o.p.set(b.x, Y + R, b.z); o.seen = true;
      }
      const c = LINEAR[o.id > 8 ? o.id - 8 : o.id]; this.col[i].set(c.x, c.y, c.z, o.id > 8 ? 1 : 0); this.U.uBall.value[i].set(o.p.x, o.p.y, o.p.z, o.seen && (!o.pocket || o.p.y > Y - 0.02) ? R : 0); this.ids.setX(i, o.id); m4.compose(o.p, o.q, one); if (!o.seen) m4.makeScale(0, 0, 0); this.mesh.setMatrixAt(i, m4); });
    for (let i = N; i < BALLS; i++) this.U.uBall.value[i].w = 0; this.mesh.count = N; this.mesh.instanceMatrix.needsUpdate = this.ids.needsUpdate = true;
  }
  forget() { this.all = []; }
  dispose() { this.m.dispose(); (this.behind.material as THREE.Material).dispose(); this.behind.dispose(); this.mesh.geometry.dispose(); this.mesh.dispose(); this.sheet.dispose(); this.cube?.dispose(); }
}

// ---- cues, chalk, the rest
type Prof = [z: number, r: number][];
/** Something turned, along z. */
const along = (k: Kit, mat: string, p: Prof, tint: RGB, seg = 14, o: object = {}) => k.grid(mat, p.map(([z, r]) => Array.from({ length: seg + 1 }, (_, i): P3 => { const a = (i / seg) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, z]; })), { tint, flip: true, rot: true, ...o });
const MAPLE: RGB = [0.98, 0.76, 0.47], IVORY = hex("#efe6d0"), BLUE = hex("#3f8fb8");
export interface CueLook { wood: RGB; point: RGB; ring: RGB; wrap: RGB }
export const CUE_LOOKS: Record<"mine" | "theirs", CueLook> = { mine: { wood: hex("#7a2f22"), point: hex("#e9c98f"), ring: hex("#d9b36a"), wrap: hex("#2b2a2c") }, theirs: { wood: hex("#241a16"), point: hex("#2f8f84"), ring: hex("#e6dcc4"), wrap: hex("#6a4a34") } };
/** How thick a cue is, `d` metres from its tip. */
export const thick = (d: number) => (d < 0.74 ? 0.0063 + Math.max(0, d - 0.12) * 0.0068 : 0.0112 + (Math.min(d, 1.42) - 0.76) * 0.0057);
export function makeCue(T: Things, name: string, C: CueLook): THREE.Group {
  return T.make(name, (k) => {
    along(k, "cloth", [[0, 0.0002], [-0.0006, 0.0034], [-0.0022, 0.0054], [-0.004, 0.0060]], BLUE); along(k, "leather", [[-0.004, 0.0060], [-0.0085, 0.0062]], hex("#4a3426")); along(k, "gloss", [[-0.0085, 0.00625], [-0.033, 0.0063]], IVORY);
    along(k, "oak", Array.from({ length: 9 }, (_, i): [number, number] => { const d = 0.033 + (i / 8) * 0.707; return [-d, thick(d)]; }), MAPLE);
    along(k, "brass", [[-0.74, 0.0106], [-0.7405, 0.0111], [-0.752, 0.0112], [-0.7525, 0.0109]], [0.86, 0.66, 0.38]); along(k, "gloss", [[-0.7525, 0.0109], [-0.753, 0.0113], [-0.764, 0.0113]], hex("#181414")); along(k, "gloss", [[-0.764, 0.0113], [-0.767, 0.0113]], C.ring);
    along(k, "gloss", [[-0.767, thick(0.767)], [-0.9, thick(0.9)], [-1.03, thick(1.03)]], C.wood);
    // (points of a lighter wood let into the butt, four round it, each with a thin line beside it)
    for (let j = 0; j < 4; j++) for (const [grow, tint, len, wide] of [[0.00022, C.ring, 0.206, 0.66], [0.0004, C.point, 0.19, 0.50]] as [number, RGB, number, number][]) { const n = 7, a0 = (j / 4) * Math.PI * 2; k.grid("gloss", Array.from({ length: n }, (_, i) => { const u = i / (n - 1), d = 1.028 - u * len, w = wide * (1 - u) + 0.004, r = thick(d) + grow; return [-1, -0.5, 0, 0.5, 1].map((s): P3 => { const a = a0 + s * w; return [Math.cos(a) * r, Math.sin(a) * r, -d]; }); }), { tint }); }
    along(k, "gloss", [[-1.03, thick(1.03) + 0.0001], [-1.034, thick(1.034) + 0.0003], [-1.04, thick(1.04)]], C.ring); along(k, "linen", [[-1.04, thick(1.04) + 0.0002], [-1.16, thick(1.16) + 0.0004], [-1.30, thick(1.3) + 0.0002]], C.wrap); along(k, "gloss", [[-1.30, thick(1.30)], [-1.304, thick(1.304) + 0.0004], [-1.31, thick(1.31)]], C.ring);
    along(k, "gloss", [[-1.31, thick(1.31)], [-1.418, thick(1.418)]], C.wood); along(k, "gloss", [[-1.418, thick(1.418)], [-1.424, thick(1.42) + 0.0002], [-1.43, thick(1.42)]], C.ring); along(k, "rubber", [[-1.43, 0.0147], [-1.444, 0.0143], [-1.449, 0.0125], [-CUE, 0.0002]], hex("#1b1a1a"));
  }, 0);
}
export const makeChalk = (T: Things) => T.make("chalk", (k) => { k.box("cloth", 0, -0.011, 0, 0.022, 0.019, 0.022, { tint: hex("#2f6f9a"), bevel: 0.0016, skip: "" }); k.lathe("cloth", 0, 0.008, 0, [[0.0102, 0], [0.0095, 0.0012], [0.004, -0.0014], [0.0002, -0.0018]].reverse() as [number, number][], 14, { tint: mul(BLUE, 1.15) }); }, 0);
/** The rest, for balls nobody reaches: a long stick with a brass head that carries the cue. The head stands at 0, 0, 0, the stick goes to -z. */
export const REST = { y: 0.056, len: 1.5 };
export const makeRest = (T: Things) => T.make("rest", (k) => {
  const G: RGB = [0.86, 0.66, 0.38], H = REST.y - 0.007, out: [number, number][] = [[-0.044, 0.002], [-0.037, 0.030], [-0.026, H - 0.004], [-0.019, H + 0.003], [-0.014, H - 0.003], [-0.0085, H - 0.0005], [-0.0065, H + 0.006], [0.0065, H + 0.006], [0.0085, H - 0.0005], [0.014, H - 0.003], [0.019, H + 0.003], [0.026, H - 0.004], [0.037, 0.030], [0.044, 0.002], [0.030, 0.002], [0.020, 0.018], [0, 0.024], [-0.020, 0.018], [-0.030, 0.002]].map(([x, y]) => [x, Math.min(y, H + (Math.abs(x) < 0.012 ? -0.001 : 0.004))]) as [number, number][];
  k.poly("gloss", [0, 0, 0.004], [1, 0, 0], [0, 1, 0], out.slice().reverse(), [], { tint: [0.52, 0.34, 0.11] }); k.poly("gloss", [0, 0, -0.004], [-1, 0, 0], [0, 1, 0], out.map(([x, y]): [number, number] => [-x, y]), [], { tint: [0.52, 0.34, 0.11] }); const L = [...out, out[0]]; k.grid("gloss", [L.map(([x, y]): P3 => [x, y, -0.004]), L.map(([x, y]): P3 => [x, y, 0.004])], { tint: [0.42, 0.27, 0.09], flip: true });
  along(k, "brass", [[0.0062, 0.0002], [0.005, 0.0055], [0.002, 0.0072], [-0.05, 0.0085], [-0.10, 0.0088]], G, 12, {}); along(k, "oak", [[-0.10, 0.0084], [-0.8, 0.0098], [-REST.len, 0.0118]], hex("#a8713f"), 12); along(k, "rubber", [[-REST.len, 0.0118], [-REST.len - 0.004, 0.009], [-REST.len - 0.005, 0.0002]], hex("#1b1a1a"), 12);
}, 0);

// ---- what tells where one aims: light laid on the cloth, soft at its edges, in the colours the game has for it
const GLOW = (frag: string, u: Record<string, THREE.IUniform>, more: THREE.ShaderMaterialParameters = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uE: { value: 0.3 }, uT: { value: 0 }, ...u }, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, vertexShader: "varying vec2 vU; varying vec3 vN, vV; void main(){ vU = uv; vec4 p = modelViewMatrix * vec4(position, 1.); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }", fragmentShader: `varying vec2 vU; varying vec3 vN, vV; uniform float uE, uT; ${frag}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`, ...more });
// All four pixels around the centre can have the same radius. Keep the two edges distinct at .028.
const ringGlow = (tint: string) => `uniform float uIn, uK; void main(){ float r=length(vU-.5)*2., e=max(fwidth(r),1e-9), d=r-uIn, k=smoothstep(-(.028+e),-(.028-e*.2),-abs(d)), g = exp(-abs(d) * 9.) * .5 * step(uIn - .24, r) * smoothstep(-1.,-.82,-r); gl_FragColor = vec4(${tint} * uE * (1. + .35 * k), clamp(k * .95 + g, 0., 1.) * uK);`;
export class Marks {
  readonly group = new THREE.Group(); private line: THREE.Mesh; private trail: THREE.Mesh; private ghost: THREE.Mesh; private foot: THREE.Mesh; private ring: THREE.Mesh; private holes = new Map<Pocket, THREE.Mesh>(); private plus: THREE.Sprite; private burst: THREE.Mesh; private pop = 0; private mats: THREE.ShaderMaterial[] = []; private t = 0;
  constructor(exposure: number) {
    const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mk = (g: THREE.BufferGeometry, m: THREE.ShaderMaterial, order = 1) => { m.uniforms.uE.value = 1.5 / exposure; this.mats.push(m); const o = new THREE.Mesh(g, m); o.renderOrder = order; o.visible = false; o.frustumCulled = false; this.group.add(o); return o; }, V = (x = 0) => ({ value: x }), bar = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5);
    // the cue ball's way: round points as in the game, a little longer than wide, running slowly ahead
    this.line = mk(bar, GLOW("uniform float uL, uW; void main(){ float s = (1. - vU.y) * uL, x = (vU.x - .5) * uW, q = mod(s - uT * .035, .034) - .017; vec2 p = vec2(x, max(0., abs(q) - .0045)); float r = length(p), e = fwidth(x) + .0002, k = smoothstep(-(.0044+e*.6),-(.0044-e*.6),-r), g = exp(-r * r / .00009) * .4, end = smoothstep(0., .03, s) * smoothstep(-(uL+.001),-(uL-.02),-s); gl_FragColor = vec4(mix(vec3(.05, .12, .07), vec3(1., .93, .74) * uE, clamp(k + g * .6, 0., 1.)), clamp(k + g, 0., 1.) * end);", { uL: V(1), uW: V(0.034) }));
    // where the ball that is hit will go: a warm line with an arrow's end
    this.trail = mk(bar, GLOW("uniform float uL, uW; void main(){ float s = (1. - vU.y) * uL, x = abs(vU.x - .5) * uW, e = fwidth(x) + .0002, h = clamp((uL - s) / .034, 0., 1.), w = s > uL - .034 ? .0145 * h : .0032, k=smoothstep(-(w+e),-(w-e),-x) * smoothstep(0., .02, s), g = exp(-x * x / .00008) * .3 * smoothstep(0., .02, s) * smoothstep(-uL,-(uL-.03),-s); gl_FragColor = vec4(vec3(1., .62, .24) * uE, clamp(k * .95 + g, 0., 1.));", { uL: V(1), uW: V(0.036) }));
    const disc = (r: number, inn: number, tint: string, order = 1) => { const o = mk(flat, GLOW(ringGlow(tint), { uIn: V(inn), uK: V(1) }), order); o.scale.setScalar(r * 2); return o; };
    this.foot = disc(R * 1.6, 0.625, "vec3(1., .93, .74)"); this.ghost = mk(new THREE.SphereGeometry(R, 28, 18), GLOW("void main(){ float f = pow(1.-clamp(dot(normalize(vN),normalize(vV)),0.,1.),2.2); gl_FragColor = vec4(vec3(1., .95, .82) * uE, .10 + .75 * f);", {}, { polygonOffset: false }), 3);
    this.ring = disc(R * 2.1, 0.60, "vec3(1., .77, .30)"); for (const id of Object.keys(POCKETS) as Pocket[]) { const o = disc(0.125, 0.61, "vec3(1., .80, .42)", 2); o.position.set(POCKETS[id].x, Y + RAIL + 0.012, POCKETS[id].z); (o.material as THREE.ShaderMaterial).polygonOffset = false; this.holes.set(id, o); o.renderOrder = 8; }
    this.burst = disc(0.17, 0.5, "vec3(1., .80, .42)", 5); (this.burst.material as THREE.ShaderMaterial).polygonOffset = false; const c = document.createElement("canvas"); c.width = 256; c.height = 128; const x = c.getContext("2d")!; x.font = "800 104px 'Helvetica Neue', Arial, sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.lineJoin = "round"; x.shadowColor = "rgba(255,190,90,.9)"; x.shadowBlur = 14; x.lineWidth = 12; x.strokeStyle = "#3a200e"; x.strokeText("+1", 128, 68); x.shadowBlur = 0; const g = x.createLinearGradient(0, 20, 0, 110); g.addColorStop(0, "#fffbe6"); g.addColorStop(1, "#ffd06a"); x.fillStyle = g; x.fillText("+1", 128, 68); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const k = 1.25 / exposure; this.plus = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, color: new THREE.Color(k, k, k), transparent: true, depthTest: false, depthWrite: false })); this.plus.renderOrder = 6; this.plus.visible = false; this.plus.raycast = () => {}; this.group.add(this.plus); this.group.name = "billiard-marks";
  }
  /** `aim`: the cue ball, which way, how far it goes, and the ball it meets. */
  update(dt: number, o: { aim: { from: Point; angle: number; length: number; end: Point; hit?: Point } | null; ball: Point | null; pocket: Pocket | null; targets: boolean; point: Pocket | null }) {
    this.t += dt; for (const m of this.mats) m.uniforms.uT.value = this.t; const a = o.aim, set = (m: THREE.Mesh, x: number, z: number, angle: number, len: number, wide: number) => { const u = (m.material as THREE.ShaderMaterial).uniforms; u.uL.value = len; u.uW.value = wide; m.position.set(x, Y + 0.0016, z); m.rotation.y = angle; m.scale.set(wide, 1, len); m.visible = len > 0.01; };
    if (a) set(this.line, a.from.x + Math.sin(a.angle) * R, a.from.z + Math.cos(a.angle) * R, a.angle, Math.max(0, a.length - R), 0.034); else this.line.visible = false; const h = a?.hit; this.trail.visible = this.ghost.visible = this.foot.visible = !!h;
    if (a && h) { this.ghost.position.set(a.end.x, Y + R, a.end.z); this.foot.position.set(a.end.x, Y + 0.0018, a.end.z); const dx = h.x - a.end.x, dz = h.z - a.end.z, l = Math.hypot(dx, dz) || 1; set(this.trail, h.x + (dx / l) * R, h.z + (dz / l) * R, Math.atan2(dx, dz), 3.6 * 2 * R - R, 0.036); }
    this.ring.visible = !!o.ball; if (o.ball) { this.ring.position.set(o.ball.x, Y + 0.002, o.ball.z); (this.ring.material as THREE.ShaderMaterial).uniforms.uK.value = 0.9 + 0.1 * Math.sin(this.t * 4); } for (const [id, q] of this.holes) { const on = id === o.pocket; q.visible = on || o.targets; (q.material as THREE.ShaderMaterial).uniforms.uK.value = on ? 1 : 0.7; (q.material as THREE.ShaderMaterial).depthTest = !on; /* (the called pocket is seen through whoever stands before it) */ q.scale.setScalar(on ? 0.262 + 0.006 * Math.sin(this.t * 4) : 0.25); }
    this.pop = o.point ? this.pop + dt / 0.5 : 0; const on = !!o.point && this.pop < 1; this.plus.visible = this.burst.visible = on; if (on) { const c = POCKETS[o.point!], u = this.pop, p = 1 + 0.2 * Math.sin(Math.min(u * 3, 1) * Math.PI); this.burst.position.set(c.x, Y + 0.063, c.z); this.burst.scale.setScalar(0.34 * (1 + u * 0.5)); (this.burst.material as THREE.ShaderMaterial).uniforms.uK.value = (1 - u) ** 1.4; this.plus.scale.set(0.19 * p, 0.095 * p, 1); this.plus.position.set(c.x, Y + 0.065 + 0.12 * u, c.z + (c.z < -0.7 ? 0.06 : 0) - 0.09 * u); this.plus.material.opacity = Math.min(1, (1 - u) * 2.6); }
  }
  dispose() { this.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); this.plus.material.map?.dispose(); this.plus.material.dispose(); }
}
/** What closes the table's pockets behind the cushions' ends: cloth under the gaps, a wall of leather up to the rail. */
export const pockets = (T: Things) => T.make("pockets", (k) => {
  const c = 0.066, tint = hex("#33705a"), hole = (x: number, z: number): [number, number][] => Array.from({ length: 26 }, (_, i) => [x + Math.cos((-i / 26) * Math.PI * 2) * c, -(z + Math.sin((-i / 26) * Math.PI * 2) * c)]); k.poly("felt", [0, Y - 0.0016, 0], [1, 0, 0], [0, 0, -1], [[-A - 0.0685, -B - 0.0685], [A + 0.0685, -B - 0.0685], [A + 0.0685, B + 0.0685], [-A - 0.0685, B + 0.0685]], SIX.map((p) => hole(p.x, p.z)), { tint: mul(tint, 0.6) });
  for (const p of SIX) { const m = p.z === 0, dir = Math.atan2(m ? 0 : Math.sign(p.z), Math.sign(p.x)), w = m ? 1.42 : Math.PI / 2 + 1.2, n = m ? 14 : 24; k.grid("leather", [Y - 0.0012, Y + 0.047].map((y) => Array.from({ length: n + 1 }, (_, i): P3 => { const a = dir - w + (2 * w * i) / n; return [p.x + Math.cos(a) * 0.0692, y, p.z + Math.sin(a) * 0.0692]; })), { tint: [0.045, 0.03, 0.022], flip: false }); }
}, 0);
