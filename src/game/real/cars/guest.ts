// Don Rigo as your passenger (or, `where`, at the wheel or in front beside you): in the taxi's back seat on the right, leaning forward while he talks, a hand on the front
// seat's back, his mouth and eyes at work as ever; you meet his eyes in the mirror. His figure (rigo.ts) was made for
// standing: it gets legs that bend and fingers here, the first time he sits down.
//
//   const guest = makeGuest(rigo, folk);                            // once; from further off (guest.far metres) a townsperson's light figure sits there for him
//   guest.ride(dt, car, { going, side, ahead }, cam, h, look);      // every frame of the ride instead of rigo.update; `look`: whose eyes he meets
//                                                                   // (a place in the world; null: the driver's in the mirror, the window now and then)
//   guest.leave();                                                  // on his feet again
import * as THREE from "three";
import type { Rigo } from "../rigo";
import { growFingers } from "./fingers";
import { Puppet, V3, clamp, dress, drift, near, puppetOf, ss, type V } from "./puppet";
import type { Folk } from "../folk";
import { tuck } from "./tuck";
import { REST, Sitter, type Drive, type Where } from "./seat";
import type { RealCar } from "./types";

const m4 = new THREE.Matrix4(), mi = new THREE.Matrix4(), one = V3(1, 1, 1);

/** Gives the trousers and shoes bones to bend at hip, knee and foot. Returns the joints' places: thigh, calf, foot, ball, left then right. */
function growLegs(cloth: THREE.SkinnedMesh): { joints: V[]; bones: THREE.Bone[] } {
  const g = cloth.geometry, P = g.getAttribute("position"), M = g.getAttribute("aM"), I = g.getAttribute("skinIndex") as THREE.BufferAttribute, W = g.getAttribute("skinWeight") as THREE.BufferAttribute, sk = cloth.skeleton, base = sk.bones.length, pel = sk.bones[0];
  const kind = (i: number) => Math.round(M.getY(i)), mid = (s: number, y: number) => { let x = 0, z = 0, n = 0; for (let i = 0; i < P.count; i++) if (kind(i) === 3 && Math.abs(P.getY(i) - y) < 0.02 && P.getX(i) * s > 0.01) { x += P.getX(i); z += P.getZ(i); n++; } return n ? V3(x / n, y, z / n) : V3(s * 0.11, y, 0); };
  const joints: V[] = [], bones: THREE.Bone[] = []; for (const s of [1, -1]) { const k = mid(s, 0.475), a = mid(s, 0.12); const L = [V3(s * 0.098, 0.872, -0.004), k, a.clone().setY(0.078), V3(a.x + s * 0.012, 0.012, a.z + 0.125)]; joints.push(...L); let from: THREE.Object3D = pel, o = V3().setFromMatrixPosition(sk.boneInverses[0].clone().invert()); for (const p of L) { const b = new THREE.Bone(); b.position.copy(p).sub(o); from.add(b); from = b; o = p; bones.push(b); } }
  joints.forEach((p, i) => { sk.bones.push(bones[i]); sk.boneInverses.push(new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)); }); sk.init(); sk.boneTexture?.dispose(); sk.boneTexture = null;
  for (let i = 0; i < P.count; i++) { const k = kind(i), x = P.getX(i), y = P.getY(i), z = P.getZ(i); if (!(k === 3 || (k === 4 && y < 0.3))) continue;
    // the thigh's share grows from under the belt down, sooner behind and at the side than in front of the hip; between the legs both share
    const crease = 0.93 - 0.05 * ss(0.02, 0.12, z), t = ss(crease, 0.80, y), l = ss(-0.028, 0.028, x), c = ss(0.545, 0.405, y), f = k === 4 ? 1 : 0; const S: [number, number][] = k === 4 ? [] : [[0, 1 - t]]; if (f) { const o = x > 0 ? 0 : 4, J = joints[o + 2], b = ss(0.055, 0.115, z - J.z); S.push([base + o + 2, 1 - b], [base + o + 3, b]); } else { const o = l > 0.5 ? 0 : 4, near_ = Math.max(l, 1 - l); S.push([base + o, t * (1 - c) * near_], [base + o + 1, t * c]); if (near_ < 0.999 && c < 0.01) S.push([base + 4 - o, t * (1 - near_)]); }
    while (S.length < 4) S.push([0, 0]); const sum = S.reduce((a, q) => a + q[1], 0) || 1; for (let j = 0; j < 4; j++) { I.setComponent(i, j, S[j][0]); W.setComponent(i, j, S[j][1] / sum); } }
  I.needsUpdate = W.needsUpdate = true; return { joints, bones };
}

export interface Guest { readonly rigo: Rigo; readonly sitter: Sitter; where: Where; /** from so far off (m from the camera) he is drawn as one of the townspeople: 260,000 triangles less */ far: number; ride(dt: number, car: RealCar, d: Drive, cam: THREE.PerspectiveCamera, h: number, look?: V | null): void; leave(): void }
export function makeGuest(rigo: Rigo, folk?: Folk | null): Guest {
  const root = rigo.root, skin = root.getObjectByName("rigo-skin") as THREE.SkinnedMesh, cloth = root.getObjectByName("rigo-clothes") as THREE.SkinnedMesh, sk = skin.skeleton, own = sk.bones.slice(), J0 = own.map((_, i) => V3().setFromMatrixPosition(sk.boneInverses[i].clone().invert())), P0 = own.map((b) => b.position.clone()), arr = (v: V) => [v.x, v.y, v.z];
  const F = [9, 13].map((h) => growFingers(skin, J0.map(arr), h)), legs = growLegs(cloth), eyes = own[5].children.filter((o) => o.name === "rigo-eye");
  // his bones in the order all our figures share
  const map: THREE.Bone[] = [...own.slice(0, 10), ...legs.bones.slice(0, 4), ...own.slice(10, 14), ...legs.bones.slice(4)], J = [...J0.slice(0, 10), ...legs.joints.slice(0, 4), ...J0.slice(10, 14), ...legs.joints.slice(4)], par = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 0, 10, 11, 12, 3, 14, 15, 16, 0, 18, 19, 20], p = new Puppet(J.map(arr), par); p.hands = F.map((f) => f.paw);
  const sit = new Sitter(p, true, 6); sit.thigh = 0.135; const eye = V3(); let car: RealCar | null = null, d: Drive | null = null, on = false, meet: V | null = null, T = 0, bend = 0.2;
  /** he sits a little towards the middle, so that the front seat's headrest is not before his face, neither for the camera nor in the mirror */
  let of: RealCar["cockpit"] | null = null, his: RealCar["cockpit"] | null = null; const inwards = (C: RealCar["cockpit"]) => { if (of !== C) { of = C; his = C.back.length > 1 ? { ...C, back: C.back.map((s) => ({ ...s, hip: [s.hip[0] - Math.sign(s.hip[0]) * 0.13, s.hip[1], s.hip[2]] as typeof s.hip })) } : C; } return his!; };
  /** his free hand goes up with a word for 0.7 to 1.1 s and lies down again; the next one comes a few seconds later */
  let raised = 0, rests = 0.25, beat = 0; const speaks = (dt: number, talk: number) => { if (talk < 0.4) { raised = 0; rests = 0.25; return; } if (raised > 0) { raised -= dt; if (raised <= 0) rests = 1.5 + 2.2 * Math.abs(Math.sin(beat * 7.3)); } else if ((rests -= dt) <= 0) { beat++; raised = 0.7 + 0.4 * Math.abs(Math.sin(beat * 12.9)); } };
  /** how he holds himself, for whichever figure is drawn */
  const posture = (dt: number, sit: Sitter, C: RealCar["cockpit"]) => {
    const S = self.where === "driver" ? C.driver : self.where === "passenger" ? C.passenger : C.back[self.where === "backL" ? 0 : 1] ?? C.passenger, front = S === C.driver || self.where === "passenger", sd = S.hip[0] < 0 ? 1 : -1, M = rigo.mouth, talk = rigo.talk; sit.forward = front ? 0.04 : bend; sit.nod = (M.loud - 0.3) * talk * 0.7 + 0.1 * drift(T, 3) * talk;
    const D = C.driver.hip, top = V3(D[0] - sd * 0.125, D[1] + 0.445, D[2] - 0.32), inner = sd > 0 ? 0 : 1, outer = 1 - inner, w = drift(T * 2.6, 1); sit.arms[inner] = self.where === "driver" ? { do: "wheel" } : front ? { do: "lap" } : { do: "free", to: top, fingers: V3(0.05 * sd, -0.16, 1), palm: V3(0, -1, -0.16), pole: V3(sd * 0.25, -1, -0.45), grip: 2 };
    sit.arms[outer] = self.where === "driver" ? { do: "wheel" } : raised > 0 ? { do: "free", to: V3(S.hip[0] - sd * (0.25 - 0.05 * w), S.hip[1] + 0.50 + 0.04 * drift(T * 3.1, 2) + 0.03 * M.loud, S.hip[2] + 0.31 + 0.03 * w), fingers: V3(sd * (0.25 + 0.3 * w), 0.5 + 0.25 * M.loud, 1), palm: V3(sd * 0.6, 0.75, -0.2), pole: V3(-sd * 0.75, -1, -0.35), grip: 1 } : { do: "lap" };
    const win = !meet && talk < 0.3 && drift(T * 0.3, 7) > 0.25; sit.look = meet ? eye.copy(meet).applyMatrix4(mi) : win ? eye.set(S.hip[0] - sd * 6, 1.3, S.hip[2] + 4) : eye.set(C.mirror[0], C.mirror[1], C.mirror[2]); sit.update(dt, C, self.where, d!, 0);
  }, seatAt = (sit: Sitter, o: THREE.Object3D) => m4.makeTranslation(sit.o.x, 0, sit.o.z).premultiply(car!.body.matrixWorld).decompose(o.position, o.quaternion, one);
  const over = (dt: number) => {
    if (!car || !d || away) return; posture(dt, sit, inwards(car.cockpit));
    p.L.forEach((q, i) => map[i].quaternion.copy(q)); own[0].position.copy(p.hip); for (const i of [6, 10]) own[i].position.copy(P0[i]); F.forEach((f) => f.paw.turns.forEach((q, i) => q.forEach((t, k) => f.bones[i][k].quaternion.copy(t)))); eyes.forEach((e, z) => e.rotation.set(clamp(-sit.eyes.y - 0.01, -0.3, 0.3), clamp(sit.eyes.x, -0.4, 0.4) + (z ? 0.018 : -0.018), 0)); seatAt(sit, root);
  };
  // ---- the light one
  let away = false, sit2: Sitter | null = null; const light = folk?.add({ who: "vinnie", x: 1e4, z: 0, rot: 0, move: "wait", bare: true, quiet: true, act: (w, dt) => { if (!on || !away || !car || !sit2) { w.x = 1e4; w.root.visible = w.shade.visible = false; return true; } posture(dt, sit2, inwards(car.cockpit)); dress(sit2.p, w.bones); seatAt(sit2, w.root); w.root.updateMatrixWorld(true); return true; } }) ?? null; if (light && folk) { sit2 = new Sitter(puppetOf(light.f, folk.parents), true, 6); sit2.thigh = 0.12; if (light.near) light.near.geometry = tuck(light.near.geometry); light.far.geometry = light.shade.geometry = tuck(light.far.geometry, 0.028); }
  const self: Guest = { rigo, sitter: sit, where: "backR", far: folk?.tier === "phone" ? 2.6 : 7,
    ride(dt, c, w, cam, h, look = null) { if (car !== c || !on) { car = c; on = true; sit.still(); } d = w; meet = look; rigo.over = over; c.body.updateWorldMatrix(true, false); T += dt; speaks(dt, rigo.talk); mi.copy(c.body.matrixWorld).invert(); bend = near(bend, 0.16 + 0.30 * rigo.talk, dt, 2.2); const e = c.body.matrixWorld.elements, dist = Math.hypot(cam.position.x - e[12], cam.position.z - e[14]); away = !!light && dist > self.far + (away ? -0.3 : 0.3); if (light) { light.x = away ? e[12] : 1e4; light.z = e[14]; light.root.position.y = e[13]; } root.visible = !away; rigo.update(dt, cam, h); },
    leave() { on = away = false; car = null; root.visible = true; if (light) light.x = 1e4; rigo.over = null; map.forEach((b) => b.quaternion.identity()); own.forEach((b, i) => b.position.copy(P0[i])); F.forEach((f) => { f.paw.lay(REST); f.bones.forEach((q) => q.forEach((b) => b.quaternion.identity())); }); root.rotation.set(0, 0, 0); },
  }; return self;
}
