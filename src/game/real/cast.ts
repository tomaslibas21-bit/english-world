// The people one talks to indoors, in the realistic look: whoever stands behind a counter, sits at a desk or brings the
// menu, each as in their portrait. One method for everybody: a shared net of points (cast/net.ts) that takes each one's
// body, one skin (cast/face.ts), clothes cut from a smooth suit (cast/wear.ts), hair lock by lock (cast/hair.ts) and one
// way to move, listen and speak (cast/life.ts). What is different from person to person is a short list: cast/people.ts.
import * as THREE from "three";
import type { Tier } from "./materials";
import { OwnShadow, normals, personMaterial, type Field, type PersonLook, type Speech } from "./person";
import { Tufts, beards, browsAndLashes, castSkin, castTuft, eyeballs, mouthParts, skins } from "./cast/face";
import { castHair, growHair, type HairMotion } from "./cast/hair";
import { Life, type Place, type Work } from "./cast/life";
import { Near, shadeUnder } from "./cast/near";
import { castCloth, dress } from "./cast/wear";
import { where } from "./cast/cloth";
import { Net, shapeOf, type F32, type N3, type Part } from "./cast/net";
import { PEOPLE } from "./cast/people";

export interface Npc {
  root: THREE.Group; /** the head's bone: where a camera looks */ head: THREE.Object3D; own: OwnShadow; tris: number; /** triangles, part by part */ parts: Record<string, number>; /** whose eyes they meet (the camera's, if nobody's) */ look: THREE.Vector3 | null;
  /** where they are, what they do meanwhile, whether you are speaking (they nod then) */ life: Life; place: Place; work: Work; listen: boolean;
  /** fixed expressions, for pictures */ fix: Record<string, number> | null;
  say(s: Speech | null, clock?: () => number): void; update(dt: number, cam: THREE.PerspectiveCamera, height: number): void; shadow(r: THREE.WebGLRenderer): void; dispose(): void;
}
export const isCast = (id: string) => id in PEOPLE;
/** Lets the page draw a picture between two steps of the work. */
const breathe = () => new Promise<void>((ok) => setTimeout(ok));
const base = () => `${import.meta.env.BASE_URL}real/cast/`;

/** A ribbon tied to a bow: two loops and two ends, lying before the braid. */
function ribbon(at: { c: N3; t: N3; o: N3; s: N3 }, r: number, bone: number) {
  const P: number[] = [], F: number[] = [], band = (way: [number, number, number][], wide: (u: number) => number) => { const C = new THREE.CatmullRomCurve3(way.map((v) => new THREE.Vector3(...v)), false, "centripetal"), m = 18, b = P.length / 3; for (let i = 0; i <= m; i++) { const p = C.getPointAt(i / m), t = C.getTangentAt(i / m), n = new THREE.Vector3(-t.y, t.x, 0).normalize(), w = wide(i / m) / 2; for (const e of [-1, 0, 1]) { const x = p.x + n.x * w * e * 0.35, y = p.y + (n.y * 0.35 + 0.75) * w * e, z = p.z + (e ? 0 : 0.0018); P.push(...[0, 1, 2].map((j) => at.c[j] + at.s[j] * x + (j === 1 ? y : 0) + at.o[j] * (z + r * 1.1))); } if (i) for (const e of [0, 1]) { const v = b + i * 3 + e; F.push(v - 3, v - 2, v, v - 2, v + 1, v); } } };
  for (const d of [1, -1]) { band([[0, 0, 0], [0.020 * d, 0.012, 0.006], [0.036 * d, 0.006, 0.004], [0.030 * d, -0.008, 0.002], [0.012 * d, -0.004, 0.001], [0, 0, 0]], (u) => 0.013 * (0.5 + 0.5 * Math.sin(u * Math.PI) ** 0.5)); band([[0, 0, 0.002], [0.010 * d, -0.018, 0.005], [0.017 * d, -0.044, 0.003], [0.020 * d, -0.060, 0.004]], (u) => 0.012 * (0.6 + 0.4 * u)); } band([[-0.006, 0, 0.004], [0, 0.001, 0.0075], [0.006, 0, 0.004]], () => 0.013);
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(F); g.computeVertexNormals(); const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = bone; W[i * 4] = 1; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); return g;
}
export async function makeNpc(renderer: THREE.WebGLRenderer, tier: Tier, id: string, field?: Field): Promise<Npc> {
  const pc = tier === "pc", at = base(), look = PEOPLE[id]; if (!look) throw new Error(`nobody called ${id} in the cast`); const [net, S] = await Promise.all([Net.load(`${at}cast.bin`), skins(renderer, tier, at)]), who = await net.person(`${at}${id}.bin`), I = net.info, J = who.marks.joints, HD = net.bone("head"), hj = J[HD], k = who.tall / I.tall;
  const root = new THREE.Group(); root.name = "cast-" + id; const bones = I.bones.map((nm, i) => { const b = new THREE.Bone(); b.name = nm; const q = I.parents[i], o: N3 = q < 0 ? [0, 0, 0] : J[q]; b.position.set(J[i][0] - o[0], J[i][1] - o[1], J[i][2] - o[2]); return b; }); I.parents.forEach((q, i) => (q < 0 ? root : bones[q]).add(bones[i])); root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones);
  await breathe(); const own = new OwnShadow(pc ? 2048 : 1024, 1.3, 2.0), px = { value: 0.001 }, L: PersonLook = { tier, own, px, clear: 0.02, field, ao: true };
  const skinned = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => { const o = new THREE.SkinnedMesh(g, m); o.name = "cast-" + name; o.bind(skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; root.add(o); return o; };
  // ---- skin: the head, which has expressions, and the rest, which has none. Fine where one looks from near (the face; on computers the
  // arms too), the net's own faces elsewhere, on the same points, one row over the other so that no gap opens
  const P = net.part("skin", 1), P0 = net.part("skin", 0), p = net.put(P, who.p), n = normals(P.surf, p), n0 = P0.surf.n * 3, C: Part = { ...P0, q: P.q.slice(0, n0) as F32 }, armOf = (i: number) => { let a = 0; for (let j = 0; j < 4; j++) { const b = P.si[i * 4 + j]; if ((b > 6 && b < 10) || (b > 14 && b < 18) || b > 21) a += P.sw[i * 4 + j]; } return a; };
  const { made: worn, tailor } = dress(net, who, look.wear, tier, { p, n, part: P, arm: (i) => armOf(i) > 0.5 }), under = Array.from({ length: P.surf.n }, (_, i) => worn.hides(where([P.q[i * 3], P.q[i * 3 + 1], P.q[i * 3 + 2]], armOf(i)))), hand = Array.from({ length: P.surf.n }, (_, i) => P.si[i * 4] > 21 || P.si[i * 4] === 9 || P.si[i * 4] === 17);
  const some = (Q: Part, test: (v: number) => boolean) => (f: number) => { for (let j = 0; j < 4; j++) if (test(Q.surf.f[f * 4 + j])) return true; return false; }, up = (v: number) => P.q[v * 3 + 1] > 1.405 && Math.abs(P.q[v * 3]) < 0.115, front = (v: number) => up(v) && P.q[v * 3 + 2] > 0.062 && P.q[v * 3 + 1] > 1.445 && P.q[v * 3 + 1] < 1.625, bare = (v: number) => !under[v], M = net.morphs(P), M0 = { d: M.d.map((d) => d.subarray(0, n0) as F32), n: M.n.map((d) => d.subarray(0, n0) as F32) }, pick = (Q: Part, keep: (f: number) => boolean, mo?: { d: F32[]; n: F32[] }) => shapeOf(Q, p, n, keep, mo), first1 = (Q: Part, f: number, t: (v: number) => boolean) => t(Q.surf.f[f * 4]);
  const skinM = castSkin(L, S, { scalp: "#" + new THREE.Color(look.hair.color).lerp(new THREE.Color(look.hair.white ?? "#cfcac2"), look.hair.grey ?? 0).multiplyScalar(0.5).getHexString(), ...look.face }, who.man), skin: THREE.BufferGeometry[] = [], head = pick(P, pc ? (f) => first1(P, f, up) : some(P, front), M); if (!pc) skin.push(pick(C, (f) => some(C, up)(f) && !(["0", "1", "2", "3"].every((j) => front(C.surf.f[f * 4 + +j]))), M0));
  const rest = (Q: Part, keep: (f: number) => boolean) => pick(Q, (f) => !first1(Q, f, up) && some(Q, bare)(f) && keep(f)); skin.push(...(pc ? [rest(P, (f) => !some(P, (v) => hand[v])(f)), rest(C, some(C, (v) => hand[v]))] : [rest(C, () => true)]));
  const heads = pc ? [head] : [head, skin[0]], face = skinned(head, skinM, "face"), others = skin.map((g) => skinned(g, skinM, "skin")), faces = pc ? [face] : [face, others[0]];
  await breathe();
  // ---- hair, lying on all that is under it; what it covers gets less light
  const near = tailor.worn, cloth = skinned(worn.geo, castCloth(L, worn.pictures), "clothes"), mo: HairMotion = { swing: { value: new THREE.Vector3() }, time: { value: 0 } }, made = growHair(net, P, who, p, n, look.hair, near, tailor.garb, tier); for (const g of [head, ...skin]) { const h = heads.includes(g); const q = g.getAttribute("aQ"), a = new Float32Array(q.count); if (h && made) { const ids = new Map<string, number>(); for (let i = 0; i < P.surf.n; i++) ids.set(`${P.q[i * 3]},${P.q[i * 3 + 1]},${P.q[i * 3 + 2]}`, i); for (let i = 0; i < q.count; i++) a[i] = made.scalp[ids.get(`${q.getX(i)},${q.getY(i)},${q.getZ(i)}`) ?? 0]; } g.setAttribute("aH", new THREE.BufferAttribute(a, 1)); }
  if (made?.points.length) { const over = new Near(0.055).add(made.points, made.points); for (const g of [head, ...skin, cloth.geometry]) shadeUnder(over, g.getAttribute("position").array, g.getAttribute("normal").array, g.getAttribute("aO") as THREE.BufferAttribute, 0.055, pc ? 0.24 : 0.5); }
  const hair = made?.geo.index ? skinned(made.geo, castHair(L, mo, look.hair.shine ?? 1), "hair") : null; void hair;
  if (made?.band) { const { at, r } = made.band, g = new THREE.TorusGeometry(r * 0.72, r * 0.26, 8, 20), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...at.s), new THREE.Vector3(...at.o), new THREE.Vector3(...at.t)).setPosition(...at.c); g.applyMatrix4(m); const c = g.getAttribute("position").count, I2 = new Uint16Array(c * 4), W2 = new Float32Array(c * 4); for (let i = 0; i < c; i++) { I2[i * 4] = net.bone("spine_03"); W2[i * 4] = 1; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I2, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W2, 4)); const mt = personMaterial({ ...L, ao: false }, { color: new THREE.Color(look.hair.tie ?? "#2a1f1a"), roughness: 0.7, side: THREE.DoubleSide }, "casttie"); skinned(g, mt, "tie"); if (look.hair.bow) skinned(ribbon(at, r, net.bone("spine_03")), mt, "tie"); }
  if (worn.glass) { const g = worn.glass; g.translate(-hj[0], -hj[1], -hj[2]); const o = new THREE.Mesh(g, personMaterial({ ...L, ao: false }, { color: new THREE.Color("#000000"), roughness: 0.04, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, "castglass", { ambient: `{ vec3 r = reflect(-geometryViewDir, geometryNormal); vec2 w = (r.xy - vec2(-.34, .46)) / vec2(.22, .16); radiance += vec3(1., .98, .94) * smoothstep(1.2, .8, abs(w.x)) * smoothstep(1.2, .8, abs(w.y)) * 3.; radiance *= ${pc ? ".7" : ".22"}; }` })); o.name = "cast-glass"; o.renderOrder = 3; bones[HD].add(o); }
  await breathe(); const T = new Tufts(); browsAndLashes(T, net, P, p, n, look.face, who.man, pc); beards(T, P, p, n, look.face, pc); const tufts = skinned(T.build(M, HD), castTuft(L), "brows");
  const eyes = eyeballs(who, L, hj, look.face, pc), mouth = mouthParts(net, who, L, hj, look.face, pc); bones[HD].add(...eyes, mouth.up, mouth.low, mouth.tongue);
  let tris = 0; const parts: Record<string, number> = {}; root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const t = (m.geometry.index?.count ?? 0) / 3; tris += t; parts[m.name.slice(5)] = (parts[m.name.slice(5)] ?? 0) + t; } });
  const v = new THREE.Vector3(), jaw = [[mouth.low, I.jaw.teethL], [mouth.tongue, I.jaw.teethL]] as [THREE.Mesh, N3][], life = new Life(bones, net, who.marks, who.man, [...id].reduce((a, c) => a + c.charCodeAt(0), 0)); Object.assign(life, look.nature); life.hips = worn.hips; if (look.work) life.work = look.work; const lag = new THREE.Vector3(), vel = new THREE.Vector3(), was = new THREE.Vector3(), now = new THREE.Vector3(); let first = true;
  const self: Npc = {
    root, head: bones[HD], own, tris, parts, life, look: null, fix: null, get place() { return life.place; }, set place(p) { life.place = p; }, get work() { return life.work; }, set work(w) { life.work = w; }, get listen() { return life.listen; }, set listen(l) { life.listen = l; },
    say(s, clock) { life.say(s, clock); },
    update(dt, cam, h) {
      px.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / h; life.look = self.look; life.update(dt, root, v.setFromMatrixPosition(cam.matrixWorld)); const set = self.fix ? { ...self.fix } : life.face; net.names.forEach((nm, i) => { for (const o of [...faces, tufts]) o.morphTargetInfluences![i] = (set[nm] ?? 0) * k; });
      const op = set.open ?? 0; for (const [o, d] of jaw) o.position.set(d[0] * k * op, d[1] * k * op, d[2] * k * op); eyes.forEach((e, i) => e.rotation.set(-life.eye.y, life.eye.x + (i ? 0.02 : -0.02), 0)); root.updateMatrixWorld(true);
      // (hair comes after the head, and settles)
      mo.time.value += dt; now.set(0, -0.2, 0).applyMatrix4(bones[HD].matrixWorld); root.worldToLocal(now); if (first) was.copy(now); first = false; v.copy(was).sub(now).multiplyScalar(0.9); was.copy(now); lag.add(v); vel.addScaledVector(lag, -90 * dt).multiplyScalar(Math.exp(-dt * 7)); lag.addScaledVector(vel, dt); const l = lag.length(); if (l > 0.03) lag.multiplyScalar(0.03 / l); mo.swing.value.copy(lag);
    },
    shadow(r) { root.updateMatrixWorld(true); skeleton.update(); tufts.visible = false; own.draw(r, root, v.set(0, 0.92, 0).applyMatrix4(root.matrixWorld)); tufts.visible = true; },
    dispose() { own.dispose(); skeleton.dispose(); root.removeFromParent(); root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
  };
  return self;
}
