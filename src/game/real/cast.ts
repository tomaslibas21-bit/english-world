// The people one talks to indoors, in the realistic look: whoever stands behind a counter, sits at a desk or brings the
// menu, each as in their portrait. One method for everybody: a shared net of points (cast/net.ts) that takes each one's
// body, one skin (cast/face.ts), clothes cut from a smooth suit (cast/wear.ts), hair lock by lock (cast/hair.ts) and one
// way to move, listen and speak (cast/life.ts). What is different from person to person is a short list: cast/people.ts.
import * as THREE from "three";
import { SUN } from "./light";
import { THRIFT, slim, slimMorphs } from "./thrift";
import type { Tier } from "./materials";
import { OwnShadow, personMaterial, type Field, type PersonLook, type Speech } from "./person";
import { Lists } from "./cast/coarse";
import { ahead, forget, lighter, shapesFor } from "./cast/ahead";
import { browLine, eyeballs, mouthParts, stripMaterial } from "./cast/eyes";
import { castSkin, castTuft, skins, tongueShape } from "./cast/face";
import { castHair, type HairMotion } from "./cast/hair";
import { mug } from "./cast/hold";
import { Life, type Place, type Work } from "./cast/life";
import { lamp, lit, setLamp, towards, type Lamp } from "./cast/lamp";
import { looseHair } from "./cast/locks";
import { drapedCloth } from "./cast/drape";
import { castCloth } from "./cast/wear";
import { Net, type N3 } from "./cast/net";
import { PEOPLE } from "./cast/people";

export interface Npc {
  root: THREE.Group; /** the head's bone: where a camera looks */ head: THREE.Object3D; own: OwnShadow; tris: number; /** triangles, part by part */ parts: Record<string, number>; /** whose eyes they meet (the camera's, if nobody's) */ look: THREE.Vector3 | null;
  /** where they are, what they do meanwhile, whether you are speaking (they nod then) */ life: Life; place: Place; work: Work; listen: boolean;
  /** out of doors: sets the lamp on them (indoors the room does) */ light: ((K: Lamp) => void) | null; /** in a talk: on which side of them the camera is not (1 their left, -1 their right): the light comes from there */ side: number;
  /** fixed expressions, for pictures */ fix: Record<string, number> | null;
  say(s: Speech | null, clock?: () => number): void; update(dt: number, cam: THREE.PerspectiveCamera, height: number): void; shadow(r: THREE.WebGLRenderer): void; dispose(): void;
}
export const isCast = (id: string) => id in PEOPLE;
/** They may be needed soon: their shapes are begun, beside the page (cast/ahead.ts). */
export const awaited = (tier: Tier, ids: string[]) => ahead(tier, ids.filter(isCast));
export const unawaited = (tier: Tier, ids: string[]) => forget(tier, ids);
/** Lets the page draw a picture between two steps of the work. */
const breathe = () => new Promise<void>((ok) => setTimeout(ok));
const base = () => `${import.meta.env.BASE_URL}real/cast/`;

/** A ribbon tied to a bow: two loops and two ends, lying before the braid. */
function ribbon(at: { c: N3; t: N3; o: N3; s: N3 }, r: number, bone: number) {
  const P: number[] = [], F: number[] = [], band = (way: [number, number, number][], wide: (u: number) => number) => { const C = new THREE.CatmullRomCurve3(way.map((v) => new THREE.Vector3(...v)), false, "centripetal"), m = 18, b = P.length / 3; for (let i = 0; i <= m; i++) { const p = C.getPointAt(i / m), t = C.getTangentAt(i / m), n = new THREE.Vector3(-t.y, t.x, 0).normalize(), w = wide(i / m) / 2; for (const e of [-1, 0, 1]) { const x = p.x + n.x * w * e * 0.35, y = p.y + (n.y * 0.35 + 0.75) * w * e, z = p.z + (e ? 0 : 0.0018); P.push(...[0, 1, 2].map((j) => at.c[j] + at.s[j] * x + (j === 1 ? y : 0) + at.o[j] * (z + r * 1.1))); } if (i) for (const e of [0, 1]) { const v = b + i * 3 + e; F.push(v - 3, v - 2, v, v - 2, v + 1, v); } } };
  for (const d of [1, -1]) { band([[0, 0, 0], [0.020 * d, 0.012, 0.006], [0.036 * d, 0.006, 0.004], [0.030 * d, -0.008, 0.002], [0.012 * d, -0.004, 0.001], [0, 0, 0]], (u) => 0.013 * (0.5 + 0.5 * Math.sin(u * Math.PI) ** 0.5)); band([[0, 0, 0.002], [0.010 * d, -0.018, 0.005], [0.017 * d, -0.044, 0.003], [0.020 * d, -0.060, 0.004]], (u) => 0.012 * (0.6 + 0.4 * u)); } band([[-0.006, 0, 0.004], [0, 0.001, 0.0075], [0.006, 0, 0.004]], () => 0.013);
  const g = new THREE.BufferGeometry(), n = P.length / 3; g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(F); g.computeVertexNormals(); const I = new Uint16Array(n * 4), W = new Float32Array(n * 4); for (let i = 0; i < n; i++) { I[i * 4] = bone; W[i * 4] = 1; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4)); return g;
}
export const makeNpc = async (renderer: THREE.WebGLRenderer, tier: Tier, id: string, field?: Field): Promise<Npc> => awake(await figure(renderer, tier, id, field), field);
/** Puts the figure together: its shapes (worked out beside the page, cast/shapes.ts) on bones and into their materials. Whatever moves it later is in `awake`. */
async function figure(renderer: THREE.WebGLRenderer, tier: Tier, id: string, field?: Field) {
  const pc = tier === "pc", at = base(), look = PEOPLE[id]; if (!look) throw new Error(`nobody called ${id} in the cast`); const [net, S, made] = await Promise.all([Net.load(`${at}cast.bin`), skins(renderer, tier, at), shapesFor(tier, id)]), who = made.who, I = net.info, J = who.marks.joints, HD = net.bone("head"), hj = J[HD], k = who.tall / I.tall;
  const lights = new Set<THREE.Material>(), root = new THREE.Group(); root.name = "cast-" + id; const bones = I.bones.map((nm, i) => { const b = new THREE.Bone(); b.name = nm; const q = I.parents[i], o: N3 = q < 0 ? [0, 0, 0] : J[q]; b.position.set(J[i][0] - o[0], J[i][1] - o[1], J[i][2] - o[2]); return b; }); I.parents.forEach((q, i) => (q < 0 ? root : bones[q]).add(bones[i])); root.updateMatrixWorld(true); const skeleton = new THREE.Skeleton(bones);
  const own = new OwnShadow(pc ? 2048 : 1024, 1.3, 2.0), px = { value: 0.001 }, L: PersonLook = { tier, own, px, clear: 0.02, field, ao: true };
  const K = lamp(), skinned = (g: THREE.BufferGeometry, m: THREE.Material, name: string) => { if (!lights.has(m)) { lights.add(m); lit(m, K); } const o = new THREE.SkinnedMesh(g, m); o.name = "cast-" + name; o.bind(skeleton, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; root.add(o); return o; };
  const skinM = castSkin(L, S, { scalp: "#" + new THREE.Color(look.hair.color).lerp(new THREE.Color(look.hair.white ?? "#cfcac2"), look.hair.grey ?? 0).multiplyScalar(0.5).getHexString(), ...look.face }, who.man, browLine(look.face, who.man).skin), face = skinned(made.head, skinM, "face"), others = made.skin.map((g) => skinned(g, skinM, "skin")), faces = pc ? [face] : [face, others[0]];
  skinned(made.clothes, castCloth(L, made.pictures), "clothes"); if (made.draped) skinned(made.draped, drapedCloth(L), "draped"); await breathe();
  const mo: HairMotion = { swing: { value: new THREE.Vector3() }, time: { value: 0 } }, singles: THREE.Object3D[] = []; if (made.hair) skinned(made.hair, castHair(L, mo, look.hair.shine ?? 1), "hair"); if (made.loose) { const [a, b] = looseHair(L, mo, look.hair); skinned(made.loose[0], a, "hair"); singles.push(skinned(made.loose[1], b, "hairs")); }
  if (made.band) { const { at, r } = made.band, g = new THREE.TorusGeometry(r * 0.72, r * 0.26, 8, 20), m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...at.s), new THREE.Vector3(...at.o), new THREE.Vector3(...at.t)).setPosition(...at.c); g.applyMatrix4(m); const c = g.getAttribute("position").count, I2 = new Uint16Array(c * 4), W2 = new Float32Array(c * 4); for (let i = 0; i < c; i++) { I2[i * 4] = net.bone("spine_03"); W2[i * 4] = 1; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I2, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W2, 4)); const mt = personMaterial({ ...L, ao: false }, { color: new THREE.Color(look.hair.tie ?? "#2a1f1a"), roughness: 0.7, side: THREE.DoubleSide }, "casttie"); skinned(g, mt, "tie"); if (look.hair.bow) skinned(ribbon(at, r, net.bone("spine_03")), mt, "tie"); }
  if (made.glass) { const g = made.glass, o = new THREE.Mesh(g, personMaterial({ ...L, ao: false }, { color: new THREE.Color("#000000"), roughness: 0.04, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }, "castglass", { ambient: `{ vec3 r = reflect(-geometryViewDir, geometryNormal); vec2 w = (r.xy - vec2(-.34, .46)) / vec2(.22, .16); radiance += vec3(1., .98, .94) * smoothstep(1.2, .8, abs(w.x)) * smoothstep(1.2, .8, abs(w.y)) * 3.; radiance *= ${pc ? ".7" : ".22"}; }` })); o.name = "cast-glass"; o.renderOrder = 3; bones[HD].add(o); }
  await breathe(); const lines = skinned(made.brows, stripMaterial(L), "brows"), moved: THREE.SkinnedMesh[] = [...faces, lines]; lines.renderOrder = 2; if (made.beard) moved.push(skinned(made.beard, castTuft(L), "beard"));
  const { balls: eyes, still } = eyeballs(who, L, hj, look.face, pc), mouth = mouthParts(net, who, L, hj, look.face, pc, (m) => tongueShape(net, who, hj, pc, m)); for (const o of [...eyes, ...still, mouth.up, mouth.low, mouth.tongue]) { const q = o.material as THREE.Material; if (!lights.has(q)) { lights.add(q); lit(q, K); } bones[HD].add(o); }
  let tris = 0; const parts: Record<string, number> = {}; root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { const t = Math.min(m.geometry.drawRange.count, m.geometry.index?.count ?? 0) / 3; tris += t; parts[m.name.slice(5)] = (parts[m.name.slice(5)] ?? 0) + t; } });
  const jaw = [[mouth.low, I.jaw.teethL], [mouth.tongue, I.jaw.teethL]] as [THREE.Mesh, N3][], life = new Life(bones, net, who.marks, who.man, [...id].reduce((a, c) => a + c.charCodeAt(0), 0)); Object.assign(life, look.nature); life.hips = made.hips; if (look.work) life.work = look.work; root.add(life.touch.mesh); if (look.holds) { const o = mug(L, ...look.holds); lights.add(o.material as THREE.Material); lit(o.material as THREE.Material, K); o.rotation.y = -0.35; root.add(o); life.mug = o; }
  const two: THREE.BufferGeometry[] = []; root.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.BufferGeometry | undefined; if (g?.userData.lists) two.push(g); }); slim(root); slimMorphs(root); const lists = pc ? lighter(tier, root, 0.0008, 0.002) : new Lists(two); return { lists, root, bones, HD, skeleton, own, px, tris, parts, life, jaw, eyes, moved, singles, lines, names: net.names, mo, k, K };
}
function awake({ lists, root, bones, HD, skeleton, own, px, tris, parts, life, jaw, eyes, moved, singles, lines, names, mo, k, K }: Awaited<ReturnType<typeof figure>>, field?: Field): Npc {
  const v = new THREE.Vector3(), lag = new THREE.Vector3(), vel = new THREE.Vector3(), was = new THREE.Vector3(), now = new THREE.Vector3(); let first = true, by: number[] = [NaN, 0, 0, 0, 0], shines = false; const aim = lamp(); const keep = new THREE.Vector3(); own.uniforms.ownR.value.multiplyScalar(3);
  const self: Npc = {
    root, head: bones[HD], own, tris, parts, life, look: null, light: null, side: 0, fix: null, get place() { return life.place; }, set place(p) { life.place = p; }, get work() { return life.work; }, set work(w) { life.work = w; }, get listen() { return life.listen; }, set listen(l) { life.listen = l; },
    say(s, clock) { life.say(s, clock); },
    update(dt, cam, h) {
      px.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / h; { const q = root.position, r = root.rotation.y, six = field?.u?.uFieldSix.value ?? 0; if (!(Math.abs(by[0] - q.x) + Math.abs(by[1] - q.z) < 0.3 && Math.abs(by[2] - r) < 0.3 && by[3] === six && by[4] === self.side)) { const now = Number.isNaN(by[0]); by = [q.x, q.z, r, six, self.side]; shines = setLamp(aim, field, q.x, q.z, r, self.side); if (now) towards(K, aim, 1); } towards(K, aim, 1 - Math.exp(-dt * 3)); if (self.light) { self.light(K); shines = true; } } life.look = self.look; life.update(dt, root, v.setFromMatrixPosition(cam.matrixWorld)); const set = self.fix ? { ...self.fix } : life.face; names.forEach((nm, i) => { for (const o of moved) o.morphTargetInfluences![i] = (set[nm] ?? 0) * k; });
      const op = set.open ?? 0; for (const [o, d] of jaw) o.position.set(d[0] * k * op, d[1] * k * op, d[2] * k * op); eyes.forEach((e, i) => e.rotation.set(-life.eye.y, life.eye.x + (i ? 0.02 : -0.02), 0)); root.updateMatrixWorld(true); { const c = cam.matrixWorld.elements, q = root.position, off = Math.hypot(c[12] - q.x, c[14] - q.z); for (const o of singles) o.visible = off < 4.5; /* (single hairs: only from near) */ lists.far(THRIFT.phone ? off : off * 0.6); }
      // (hair comes after the head, and settles)
      mo.time.value += dt; now.set(0, -0.2, 0).applyMatrix4(bones[HD].matrixWorld); root.worldToLocal(now); if (first) was.copy(now); first = false; v.copy(was).sub(now).multiplyScalar(0.9); was.copy(now); lag.add(v); vel.addScaledVector(lag, -90 * dt).multiplyScalar(Math.exp(-dt * 7)); lag.addScaledVector(vel, dt); const l = lag.length(); if (l > 0.03) lag.multiplyScalar(0.03 / l); mo.swing.value.copy(lag);
    },
    shadow(r) { root.updateMatrixWorld(true); skeleton.update(); lines.visible = false; const seen = singles.map((o) => o.visible); for (const o of singles) o.visible = false; keep.copy(SUN); if (shines) SUN.copy(K.dir.value); lists.shade(() => own.draw(r, root, v.set(0, 0.92, 0).applyMatrix4(root.matrixWorld))); SUN.copy(keep); lines.visible = true; singles.forEach((o, i) => { o.visible = seen[i]; }); },
    dispose() { own.dispose(); skeleton.dispose(); root.removeFromParent(); root.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); },
  };
  return self;
}
