// The surf lesson drawn in the realistic look. The rules and where everything is stay the game's own (src/game/surf/):
// every frame this reads them and puts the sea, the wave, the surfers, their boards and the camera where they say.
import * as THREE from "three";
import type { Surf } from "../../surf/Surf";
import { STEP_OFF, type Wave } from "../../surf/logic";
import { AHEAD, RIDE_FORWARD, sstep, waveHeight, waveReach } from "../../surf/wave";
import { SEA_LEVEL, swell as oldSwell } from "../../water";
import type { Field } from "../person";
import type { Tier } from "../materials";
import { makeBoards, type Deck, type Kind } from "./boards";
import { makeSurfer, type SurferState } from "./rider";
import { Ride } from "./ride";
import { WaveSound } from "./sound";
import { makeSpray } from "./spray";
import { makeSurfWater, type SurfWater, type Swell } from "./water";

export interface SurfHostView { renderer: THREE.WebGLRenderer; tier: Tier; /** the town's group (what is in it is drawn) */ group: THREE.Group; scene: THREE.Scene; field?: Field; /** where the pictures lie */ at: string; woman: boolean; ground(x: number, z: number): number }
export interface SurfScene {
  /** Puts everything where the lesson has it; `cam` becomes the film's camera. */
  update(dt: number, surf: Surf, cam: THREE.PerspectiveCamera, aspect: number, height: number): void;
  /** before the picture: the shadows people throw on themselves */ shadows(): void;
  show(on: boolean): void; readonly on: boolean; /** where the learner is */ me: THREE.Vector3; /** the learner's board on the wave, and the water (for looking at) */ board: Ride; water: SurfWater; focus: number; dispose(): void;
}
const V3 = THREE.Vector3, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), near = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), mix = (a: number, b: number, k: number) => a + (b - a) * k;
/** How much higher the ridden wave stands by its curl than the game's own (and by how much its shoulder runs out lower): nothing in the rules hangs on it. */
const PEAK = 0.42;
/** The lesson in the water is drawn this much further out than the rules have it (m), all of it alike: the real beach is flat, and a ride should end in knee-deep
 *  water, not on dry sand. */
const OUT = 5.4;

export async function makeSurfScene(T: SurfHostView): Promise<SurfScene> {
  const r = T.renderer, pc = T.tier === "pc", base = T.at, [hero, coach] = await Promise.all([makeSurfer(r, T.tier, T.woman ? "woman" : "man", base, T.field), makeSurfer(r, T.tier, "coach", base, T.field)]);
  const group = new THREE.Group(); group.name = "surf-lesson"; group.visible = false; T.group.add(group);
  // ---- what the water mirrors: a look round from the lane, once
  const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sky = { value: cube.texture as THREE.Texture | null }; let looked = false;
  const water = makeSurfWater(r, T.tier, sky, T.scene.fog as THREE.FogExp2), spray = makeSpray(T.tier, water), boards = makeBoards(r, T.tier, T.scene.environment), leash = boards.leash(2.1), leash2 = boards.leash(1.9); group.add(water.mesh, spray.group, hero.root, coach.root, leash.mesh, leash2.mesh);
  water.shade(hero.own.uniforms as unknown as Record<string, THREE.IUniform>);
  const cb = boards.mesh("coach"); group.add(cb); let rack: THREE.Group | null = null, bm: THREE.Group | null = null, kind: Kind | null = null;
  const caps = new WeakMap<object, { cap: number; curl: number; ride: number; z: number; v: number; /** how much further out it is drawn than the rules have it: it waits behind the learner until it is time to stand up */ back: number; rule: number }>(), board = new Ride(), hers = new Ride(), me = new V3(), place = new V3(), place2 = new V3(), at = new V3(), at2 = new V3(), rot = new THREE.Euler(0, 0, 0, "YXZ"), rot2 = new THREE.Euler(0, 0, 0, "YXZ"), tail = new V3(), a = new V3(), b = new V3(), step = { left: new V3(), right: new V3(), blend: 0 };
  const st = (): SurferState => ({ prone: 0, stance: 0, crouch: 0, pitch: 0, stroke: 0, wobble: 0, straddle: 0, swim: 0, flip: 0, lean: 0, duck: 0, popT: 9, boost: 0, skid: 0, rail: 0, walk: false, moveSpeed: 0, heading: 0, wet: 0, pose: "stand" }), s1 = st(), s2 = st();
  const roar = new WaveSound(), camP = new V3(), camL = new V3(), toP = new V3(), toL = new V3(), velP = new V3(), velL = new V3(), shake = new V3(); let fov = 50, cut = true, time = 0, wasLogic: object | null = null, ride = 0, up = false, up2 = false, ebb = 0, strokes = 0, fallAt = -1, wasDuck = 0, wasPhase = "", glide = 0, tilt = { p: 0, r: 0, y: 0 }, tilt2 = { p: 0, r: 0, y: 0 }, sprayAcc = 0, open = 0, wasT = -1, wet = 0;

  /** A board lying on the water at (x, z), pointing `yaw`: how high, nose down, rolled. */
  const float = (x: number, z: number, yaw: number, len: number) => { const f = Math.sin(yaw), c = Math.cos(yaw), h = len * 0.3, n = water.at(x + f * h, z + c * h), t = water.at(x - f * h, z - c * h), m = water.at(x, z); return { y: (n.y + t.y + m.y) / 3, p: -Math.atan((n.y - t.y) / (2 * h)), r: Math.atan(m.dx * c - m.dz * f) }; };
  const waves = (surf: Surf, dt: number, gx: number, d: number) => {
    const L = surf.logic!, V = surf.view, demo = surf.demonstrating, list: Swell[] = []; /* (after her last word the wave has broken and spends itself in the shallows) */ const spent = (L.phase === "ride" && !L.marks.includes("pending")) || !!L.landingWave; ebb = spent ? Math.min(1, ebb + dt * (0.45 + 1.2 * L.landing)) : 0; let hero: Swell | null = null, best = 1e9, stream = 0, across = 0; water.lane = V.spot.x; water.wide = 48;
    V.waves.forEach((wv, i) => {
      const w: Wave | { d: number; h: number; white: boolean } | undefined = demo ? (i === 0 ? V.demoWave : undefined) : L.waves[i]; if (!w) return; const mine = w === L.ridingWave || w === L.landingWave || (L.phase === "catch" && (w as Wave).yes && !(w as Wave).past) || demo, rule = V.spot.z - OUT - w.d + AHEAD, h = demo ? (wv.u.uH.value as number) * (wv.u.uFade.value as number) : waveHeight(w.h) * waveReach(w.d + OUT) * sstep(-2.5, 1.5, w.d + OUT - 2) * (w === L.landingWave ? 0.12 : 1 - 0.9 * ebb), rx = demo ? water.lane + 4.6 : gx;
      let c = caps.get(w); if (!c) caps.set(w, (c = { cap: w.white && !mine ? 0.6 : -1, curl: rx + (w.white ? -4 : -6), ride: 0, z: rule, v: 0, back: 0, rule }));
      // (the rules move it at once when the learner stands up, or turns for it: it goes on from where it was)
      if (dt > 0 && mine && !demo) { const jump = rule - c.rule - c.v * dt; if (Math.abs(jump) > 0.3 && Math.abs(jump) < 14) c.back += jump; const w2 = L.phase === "catch" ? (L.todo?.do === "up" ? 0.45 : 3.3) : 0; c.back = near(c.back, w2, dt, L.phase === "ride" ? 2.1 : w2 < c.back ? 1.5 : 1.0); } else if (!mine) c.back = near(c.back, 0, dt, 1); c.rule = rule; const z = rule - c.back, gap = w.d + c.back - d; if (dt > 0) { c.v = near(c.v, clamp((z - c.z) / dt, 0, 6), dt, 5); c.z = z; }
      const close = mine && (demo || L.phase === "ride" || w === L.landingWave || gap < 4.4); c.ride = near(c.ride, close ? 1 : 0, dt, 1.6);
      const want = demo ? (V.demoT > 1.5 ? 1.6 : 0.2) : mine ? (close ? 2 : sstep(14, 4.5, gap) - 1) : w.white ? 2 : w.d < 13 ? 2 : -1 + 0.75 * sstep(34, 14, w.d); c.cap += clamp(want - c.cap, -1.5 * dt, (mine ? 2.6 : 1.2) * dt);
      const curl = mine ? rx - mix(6, 2.95 + 0.55 * Math.sin(time * 0.47) + 0.3 * Math.sin(time * 1.03 + 2) - 0.35 * (L.phase === "ride" ? L.lean : 0), c.ride) : w.white ? rx + 3.4 + clamp((d - w.d) * 0.5, -9, 5) : rx - 5 + clamp((d - w.d) * 0.4, -4, 5); c.curl = near(c.curl, curl, dt, mine ? 1.5 : 2.5);
      const o: Swell = { z, h, curl: c.curl, cap: c.cap, bend: demo ? 0 : (wv.u.uShoulder.value as THREE.Vector2).y, peak: PEAK * c.ride }; if (demo) { water.wide = 32; water.lane = V.spot.x + 4.5; o.bend = 0.8; o.peak = 0.36 * c!.ride; }
      if (o.h > 0.01) { list.push(o); const far = mine ? 0 : Math.abs(w.d - d - 1) + (w.d < d - 2 ? 12 : 0); if (far < best) { best = far; hero = o; } }
      if (mine) { stream = Math.max(stream, c.ride * (4.4 - c.v)); across = Math.max(across, c.ride * (L.phase === "ride" || demo ? 1 : 0.15)); }
    });
    water.swells = list.slice(0, 4); water.hero = hero; const flat = (L.phase === "ride" || w0(L) ? L.landing : 0); water.stream.x = near(water.stream.x, -(demo ? (up2 ? hers.speed * Math.sin(hers.yaw) : 1.5) : up ? board.speed * Math.sin(board.yaw) : 1.2) * across * (1 - flat), dt, 3); water.stream.y = near(water.stream.y, -stream * (1 - flat), dt, 3);
  };
  const w0 = (L: { landingWave: unknown }) => !!L.landingWave;

  const self: SurfScene = {
    me, focus: 0, board, water, get on() { return group.visible; },
    show(on) { if (group.visible === on) return; group.visible = on; cut = true; if (!on) { roar.stop(); boards.cast(null); wasLogic = null; } },
    update(dt, surf, cam, aspect, H) {
      const L = surf.logic!, V = surf.view, S = V.spot, P = V.player, sf = P.surf!, pp = place.copy(P.root.position), tall = aspect < 1 / 1.15; if (L !== wasLogic) { wasLogic = L; cut = true; water.reset(); ride = 0; up = false; strokes = V.strokes; fallAt = -1; wet = 0; }
      if (!looked) { looked = true; const c = new THREE.CubeCamera(0.3, 700, cube), tone = r.toneMapping, t = r.getRenderTarget(); c.position.set(S.x, 1.3, S.z - 6); r.toneMapping = THREE.NoToneMapping; const hid = [water.mesh, spray.group, hero.root, coach.root, cb, leash.mesh, leash2.mesh].map((o) => [o, o.visible] as const); for (const [o] of hid) o.visible = false; T.scene.add(c); c.update(r, T.scene); T.scene.remove(c); for (const [o, on] of hid) o.visible = on; r.toneMapping = tone; r.setRenderTarget(t); }
      if (!rack) { rack = boards.rack(S, T.ground); group.add(rack); }
      time += dt; const onBeach = L.phase === "intro" || L.phase === "board" || (L.phase === "over" && L.pose !== "walk"), pose = onBeach ? "walk" : L.pose, out = onBeach ? 0 : OUT, demo = surf.demonstrating, landing = L.phase === "ride" ? L.landing : 0, settled = L.landingWave !== null, flat = settled ? 1 : sstep(0, 0.67, landing), release = settled ? 1 : sstep(0.79, 1, landing);
      pp.z -= out; const d = L.d, gx = S.x - L.x; if (L.phase !== wasPhase) { if (L.phase === "wait" && wasPhase === "again") { cut = true; water.reset(); } if (wasPhase === "board") cut = true; wasPhase = L.phase; }
      ride = near(ride, pose === "stand" ? 1 : 0, dt, 5); me.set(up ? mix(pp.x, board.p.x, ride) : pp.x, 0, up ? mix(pp.z, board.p.z, ride) : pp.z); water.rider = gx; { const o = L.phase === "ride" ? L.opening : null, g = L.phase === "ride" ? L.clearedOpening : null; open = o ? near(open, 1, dt, 7) : 0; water.gate = o ? { x: S.x - o.center, half: o.half, k: open } : null; water.gone = g ? { x: S.x - g.center, half: g.half, k: Math.min(1, L.boostT / 0.3) } : null; } waves(surf, dt, gx, d); water.update(dt, me);
      wet = onBeach ? 0 : Math.min(1, wet + dt * (pose === "swim" || L.duckT > 0 ? 3 : 0.25)); boards.wet.value = onBeach ? 0 : 1;
      // ---- the learner's board
      const want = (L.board ?? null) as Kind | null; if (want !== kind) { if (bm) group.remove(bm); bm = want ? boards.mesh(want) : null; if (bm) group.add(bm); kind = want; } if (bm) bm.visible = true;
      const old = L.board ? V.boards.get(L.board) : null, W0 = water.at(pp.x, pp.z), oldSea = SEA_LEVEL + oldSwell(pp.x, pp.z, wasT < 0 ? 0 : wasT); void oldSea; let thick = 0.09, gY = T.ground(pp.x, pp.z);
      const dip = L.duckT > 0 ? Math.sin(Math.PI * clamp(1 - L.duckT, 0, 1)) : 0;
      if (bm && old) {
        const D = bm.userData.deck as Deck, yaw = onBeach ? Math.PI / 2 + 0.12 : old.rotation.y, bx = old.position.x + (onBeach ? 0.05 : 0), bz = old.position.z - out - (onBeach ? 1.15 : 0); thick = D.thick; const f = float(bx, bz, yaw, D.len); let y = f.y, p = f.p, q = f.r, quick = 14;
        if (onBeach) { /* (on the sand in front of the two of them) */ } const riding = pose === "stand" && !settled; if (!riding) up = false;
        if (riding) { /* (ride.ts) */ if (!up) { up = true; board.from(bm.position.x, tilt.y, bm.position.z, bm.rotation.y, tilt.p, tilt.r, bx, bz); } board.step(cut ? 0.3 : dt, { x: bx, z: bz, t: L.rideT, lean: L.lean, crouch: L.crouch, pitch: L.pitch, boost: L.boostT / 0.6, skid: L.skidT / 0.25, rail: L.rail, wobble: L.wobble, flat, yaw: old.rotation.y, deck: D as Deck, at: water.at, time }); y = board.p.y; p = board.pitch; q = board.roll; if (landing > 0) y = Math.max(y, T.ground(bx, bz) + 0.02); }
        else if (pose === "prone" || pose === "duck") { y -= 0.05; p = f.p * 0.9 - 0.035; if (dip > 0) { y -= dip * 0.72; p += dip * 0.5 * (L.duckT > 0.5 ? 1 : -0.45); } }
        else if (pose === "sit") { y -= 0.075; p = f.p * 0.7 - 0.13; q *= 0.6; }
        else if (pose === "walk") { y = onBeach ? T.ground(bx, bz) + 0.03 : Math.max(T.ground(bx, bz) + 0.02, f.y - 0.05); p *= onBeach ? 0 : 0.8; q *= onBeach ? 0 : 0.8; }
        else { y -= 0.05; const roll = old.rotation.z, k = clamp(1 - L.fallT / 0.55, 0, 1); q = mix(q, roll, k); }
        if (!riding) q = clamp(q, -0.55, 0.55); const sn = cut || dt === 0 || riding; tilt.p = sn ? p : near(tilt.p, p, dt, quick); tilt.r = sn ? q : near(tilt.r, q, dt, quick); tilt.y = sn ? y : near(tilt.y, y, dt, quick * 1.4); if (riding) bm.position.copy(board.p).setY(y); else bm.position.set(bx, tilt.y, bz); bm.rotation.set(tilt.p, riding ? board.yaw : yaw, tilt.r, "YXZ"); bm.updateMatrixWorld(true);
      }
      // ---- the learner
      Object.assign(s1, { prone: sf.prone, stance: sf.stance, crouch: sf.crouch, pitch: sf.pitch, stroke: V.stroke, wobble: sf.wobble, straddle: sf.straddle, swim: P.swim ?? 0, flip: P.flip ?? 0, lean: L.lean, duck: dip, popT: V.popT, boost: L.boostT / 0.6, skid: L.skidT / 0.25, rail: L.rail, walk: pose === "walk", moveSpeed: 0, heading: surf.heading, wet, pose, water: W0.y, ride: up ? { turn: board.turning, speed: board.speed, fall: board.fall, t: L.rideT } : undefined, cuff: !!bm && !onBeach });
      const floor = pose === "walk" || landing > 0; at.set(pp.x, floor ? gY : W0.y + (pp.y - (SEA_LEVEL + oldSwell(pp.x, pp.z, 0))), pp.z); rot.copy(P.root.rotation as THREE.Euler);
      if (landing > 0 && bm) { const lead = sstep(0.18, 0.73, landing), lane = gx, plant = (o: THREE.Vector3, dz: number, sx: number, sz: number, k: number) => { a.set(0, thick, dz); bm!.localToWorld(a); const x = lane + sx, z = S.z - out - L.shoreStop + sz; o.set(mix(a.x, x, k), mix(a.y, T.ground(x, z), k) + 0.12 * Math.sin(Math.PI * k), mix(a.z, z, k)); }; plant(step.right, 0.37, -0.7, 0.23, lead); plant(step.left, -0.2, -0.4, -0.21, release); step.blend = sstep(0, 0.32, landing); s1.step = step; void STEP_OFF; } else s1.step = undefined;
      hero.look = null; if (onBeach) hero.look = coach.head; else if (demo) hero.look = coach.head; else if (L.phase === "wait" || L.phase === "again") hero.look = null; else if (pose === "stand" && L.opening) hero.look = a.set(S.x - L.opening.center * 1.0 + 1.2, 1.0, pp.z + 1.6).clone();
      hero.update(dt, s1, at, rot, bm && pose !== "swim" && !(pose === "walk") ? bm : null, thick, cam, H);
      // ---- the instructor
      const c = surf.coach!, cs = c.surf!, cp = place2.copy(c.root.position), ob = V.coachBoard!; cp.z -= out; cb.visible = !onBeach; const f2 = float(cp.x, cp.z, c.root.rotation.y, 2.3); let y2 = f2.y - 0.07, p2 = f2.p * 0.7 - 0.12, r2 = f2.r * 0.6; if (demo) { const up = cs.stance; y2 = f2.y + mix(-0.05, -0.02, up); p2 = f2.p * 0.86; r2 = f2.r * 0.7 * up + 0.12 * Math.sin(c.root.rotation.z * 3) * up; } const herT = V.demoT - 1.5, herLean = Math.sin((herT / 4.1) * Math.PI * 2) * 0.55 * sstep(0.9, 1.6, herT); if (demo && herT > 0) { if (!up2) { up2 = true; hers.from(cb.position.x, tilt2.y, cb.position.z, cb.rotation.y, tilt2.p, tilt2.r, ob.position.x, ob.position.z - out); } hers.step(dt, { x: ob.position.x, z: ob.position.z - out, t: herT, lean: herLean, crouch: 0.25 * sstep(1.6, 2.2, herT) * sstep(3.4, 2.8, herT), pitch: 0, boost: 0, skid: 0, rail: 0, wobble: 0, flat: sstep(3.9, 4.6, herT), yaw: 0.6, deck: cb.userData.deck as Deck, at: water.at, time: time + 5 }); } else up2 = false; const sn2 = cut || dt === 0; tilt2.p = sn2 ? p2 : near(tilt2.p, p2, dt, 14); tilt2.r = sn2 ? r2 : near(tilt2.r, r2, dt, 14); tilt2.y = sn2 ? y2 : near(tilt2.y, y2, dt, 18); cb.position.set(ob.position.x, tilt2.y, ob.position.z - out); cb.rotation.set(tilt2.p, ob.rotation.y, tilt2.r, "YXZ"); if (up2) { cb.position.copy(hers.p); cb.rotation.set(hers.pitch, hers.yaw, hers.roll, "YXZ"); tilt2.p = hers.pitch; tilt2.r = hers.roll; tilt2.y = hers.p.y; } cb.updateMatrixWorld(true);
      Object.assign(s2, { prone: cs.prone, stance: cs.stance, crouch: cs.crouch, stroke: cs.stroke, straddle: cs.straddle, popT: demo ? Math.max(0, V.demoT - 1.5) : 9, walk: onBeach, heading: c.root.rotation.y, wet: onBeach ? 0 : 0.7, water: f2.y, talk: (c as unknown as { mouthOpen?: number }).mouthOpen ?? 0, pose: onBeach ? "walk" : demo ? (V.demoT < 1.5 ? "prone" : "stand") : "sit", lean: demo ? herLean * cs.stance : 0, ride: up2 ? { turn: hers.turning, speed: hers.speed, fall: hers.fall, t: herT } : undefined, cuff: !onBeach });
      at2.set(cp.x, onBeach ? T.ground(cp.x, cp.z) : f2.y, cp.z); rot2.copy(c.root.rotation as THREE.Euler); coach.look = demo ? null : hero.head; coach.update(dt, s2, at2, rot2, onBeach ? null : cb, 0.09, cam, H);
      const tie = (l: typeof leash, o: THREE.Group | null, who: typeof hero, on: boolean, wy: number) => { l.mesh.visible = on && !!o; if (o && on) { tail.copy((o.userData.deck as { tail: THREE.Vector3 }).tail); o.localToWorld(tail); l.update(dt, tail, who.ankle, wy); } }; tie(leash, bm, hero, !onBeach && pose !== "walk", W0.y); tie(leash2, cb, coach, !onBeach, f2.y);
      splashes(surf, dt, pose, demo, landing); wasT = time;
      film(surf, dt, cam, aspect, tall, onBeach, demo, pose, flat); spray.update(dt, cam, H, 1); cut = false; { let best = 0, white = 0; for (const w of water.swells) { const k = Math.min(1, w.h / 1.2) * Math.exp(-Math.abs(w.z - me.z) / 9); if (k > best) { best = k; white = clamp((w.cap + 0.2) / 1.2, 0, 1); } } b.set(water.hero ? water.hero.curl - 2 : me.x, 0.8, water.hero?.z ?? me.z - 20).project(cam); if (dt > 0) roar.update(dt, onBeach ? 0.18 : Math.max(0.12, best), white, b.z < 1 ? clamp(b.x, -1, 1) : 0); }
    },
    shadows() { hero.shadow(r); boards.cast(hero.own); coach.shadow(r); },
    dispose() { roar.stop(); group.removeFromParent(); hero.dispose(); coach.dispose(); boards.dispose(); water.dispose(); spray.dispose(); cube.dispose(); },
  };
  /** Water thrown about, and the foam it leaves. */
  function splashes(surf: Surf, dt: number, pose: string, demo: boolean, landing: number) {
    const L = surf.logic!, V = surf.view, U = water.stream, list = water.splats; list.length = 0; water.boards.length = 0; const cut2 = (o: THREE.Group, k: number, lean: number) => { const D = o.userData.deck as { len: number; wid: number }; water.boards.push({ x: o.position.x, z: o.position.z, yaw: o.rotation.y, len: D.len, wid: D.wid, k, lean }); }; if (bm && pose !== "walk" && pose !== "swim") cut2(bm, pose === "stand" ? 1.1 * (1 - landing) : pose === "prone" ? 0.2 + 0.5 * glide : 0, pose === "stand" ? clamp(board.load + L.skidT * 3 * L.rail, -1, 1) : 0); if (cb.visible) cut2(cb, demo && V.demoT > 1.4 && V.demoT < 5.6 ? 1.1 : 0, hers.load); if (dt <= 0) return; sprayAcc += dt;
    /** `load`: which rail works, and how hard (-1 to 1; 1: the one in the wave) */
    const wake = (o: THREE.Group, load: number, k: number, yaw: number, v: number) => {
      const { len, wid } = o.userData.deck as Deck, sd = load < -0.12 ? -1 : 1, hard = Math.min(1, Math.abs(load)), fx = Math.sin(yaw), fz = Math.cos(yaw), sx = Math.cos(yaw) * sd, sz = -Math.sin(yaw) * sd, fast = clamp(v / 4.5, 0.3, 1.3);
      // a narrow line behind the tail and one along the working rail; the sheet remembers them, tears them and lets them go
      a.set(0, 0, -len * 0.47); o.localToWorld(a); list.push({ x: a.x, z: a.z, r: (pc ? 0.115 : 0.18) + 0.09 * hard, k: (0.70 + 0.2 * hard) * k }); if (hard > 0.3) { a.set(sd * wid * 0.44, 0, -len * 0.30); o.localToWorld(a); list.push({ x: a.x, z: a.z, r: pc ? 0.1 : 0.17, k: 0.75 * hard * k }); }
      for (let n = Math.floor(sprayAcc / 0.016); n > 0; n--) {
        // off the rail: a thin low sheet where it cuts in, thrown out and back; in a turn a fan from the tail's quarter
        a.set(sd * wid * 0.47, 0.02, len * (0.16 - 0.5 * Math.random())); o.localToWorld(a); at2.set(sx * (0.5 + 0.9 * hard) - fx * 0.9 + U.x * 0.30, 0.55 + 0.9 * hard, sz * (0.5 + 0.9 * hard) - fz * 0.9 + 0.5).multiplyScalar(fast); spray.burst(a, at2, (5 + 16 * hard) * k, { spread: 0.30, size: 0.007 + 0.004 * hard, life: 0.34 + 0.12 * hard, mist: 0.05, box: 0.10 });
        if (hard > 0.22) { a.set(sd * wid * 0.40, 0.02, -len * (0.30 + 0.17 * Math.random())); o.localToWorld(a); at2.set(sx * (0.9 + 2.0 * hard) - fx * 0.7 + U.x * 0.34, 1.0 + 1.9 * hard, sz * (0.9 + 2.0 * hard) - fz * 0.7 + 0.8).multiplyScalar(fast); spray.burst(a, at2, 30 * (hard - 0.12) * k, { spread: 0.24, size: 0.010 + 0.006 * hard, life: 0.55 + 0.15 * hard, mist: 0.08, box: 0.12 }); spray.burst(a, at2.multiplyScalar(0.7), 2.4 * hard * k, { spread: 0.36, size: 0.07 + 0.04 * hard, life: 0.45, mist: 0.5, box: 0.16 }); }
      } };
    if (pose === "stand" && bm && landing < 0.5) wake(bm, clamp(board.load + 0.25 + L.skidT * 3 * L.rail, -1, 1), 1 - landing * 2, bm.rotation.y, board.speed); if (demo && V.demoT > 1.5 && V.demoT < 5.4) wake(cb, clamp(hers.load + 0.25, -1, 1), 1, cb.rotation.y, hers.speed);
    if (V.strokes !== strokes) { strokes = V.strokes; glide = 0.5; const h = strokes % 2 ? hero.hands.r : hero.hands.l; b.copy(h); b.y = water.at(b.x, b.z).y; a.set(-Math.sin(surf.heading) * 0.8, 1.1, -Math.cos(surf.heading) * 0.8); spray.burst(b, a, 34, { spread: 0.6, size: 0.024, life: 0.45, box: 0.12 }); }
    glide = Math.max(0, glide - dt); if ((pose === "prone" || pose === "sit") && !L.duckT) for (const h of [hero.hands.l, hero.hands.r]) if (glide > 0 && h.y < water.at(h.x, h.z).y + 0.03) list.push({ x: h.x, z: h.z, r: 0.2, k: 0.62 });
    if (pose === "prone" && bm && glide > 0) { b.set(0, 0, -1.1); bm.localToWorld(b); list.push({ x: b.x, z: b.z, r: 0.22, k: 0.5 }); }
    const dk = L.duckT > 0 ? 1 - L.duckT : 0; if (wasDuck < 0.12 && dk >= 0.12) { b.copy(hero.head).setY(water.at(hero.head.x, hero.head.z).y); spray.burst(b, a.set(0, 1.9, -0.6), 80, { spread: 0.7, size: 0.04, life: 0.6, box: 0.35 }); } if (wasDuck < 0.86 && dk >= 0.86) { b.copy(hero.head).setY(water.at(hero.head.x, hero.head.z).y); spray.burst(b, a.set(0, 2.2, -0.5), 110, { spread: 0.6, size: 0.035, life: 0.7, box: 0.3 }); } if (dk > 0.1 && bm) list.push({ x: bm.position.x, z: bm.position.z, r: 0.75, k: 0.8 }); wasDuck = dk;
    if (pose === "swim") { if (fallAt < 0) { fallAt = 0; } const t0 = fallAt; fallAt = Math.max(fallAt + 1e-6, L.fallT); b.set(hero.head.x, water.at(hero.head.x, hero.head.z).y, hero.head.z); for (const [when, n, up] of [[0.22, 160, 3.1], [0.34, 130, 2.3], [0.5, 60, 1.5], [1.35, 60, 1.4]] as const) if (t0 < when && fallAt >= when) spray.burst(b, a.set(U.x * 0.15, up, 0.4), n, { spread: 0.75, size: 0.05, life: 0.8, mist: 0.18, box: 0.4 }); if (fallAt > 0.2 && fallAt < 1.9) list.push({ x: b.x, z: b.z, r: 0.95, k: 0.95 }); else if (fallAt > 1.9) list.push({ x: b.x, z: b.z, r: 0.4, k: 0.35 }); } else fallAt = -1;
    if (sprayAcc > 0.016) sprayAcc %= 0.016;
  }
  /** Where the film's camera stands: from the game's own places, but lower and closer, as a cameraman in the water would. */
  function film(surf: Surf, dt: number, cam: THREE.PerspectiveCamera, aspect: number, tall: boolean, onBeach: boolean, demo: boolean, pose: string, flat: number) {
    const L = surf.logic!, S = surf.view.spot, x = me.x, z = me.z, B = surf.beach, far = tall ? 1.35 : 1, C = surf.cam, wy = water.at(x, z).y; let rate = C.rate, lens = tall ? 62 : 50; const recovering = pose === "swim" && L.fallT >= 0 && L.fallT < 0.86, finalPaddles = L.phase === "catch" && (L.todo?.do !== "paddle" || (L.todo.left ?? 0) <= 2), landed = L.phase === "again" && L.landing === 1 && pose === "walk";
    if (onBeach) { toP.set(S.x + 0.1, 1.5, B.z - 4.9 * far); toL.set(S.x - 0.1, tall ? 1.0 : 1.12, B.z + 1.5); lens = tall ? 56 : 44; }
    else if (demo) { const h = cb.position, g = sstep(1.7, 3.4, surf.view.demoT); toP.set(h.x + mix(4.4, 3.7, g) * far, mix(0.75, 0.5, g) + 0.3 * Math.max(0, h.y), h.z + mix(2.6, 1.7, g) * far); toL.set(h.x - 0.5, h.y + 0.75, h.z - 0.2); rate = 5; lens = tall ? 57 : 42; const k = 1 - sstep(5.6, 6.4, surf.view.demoT); if (k < 1) { toP.lerp(a.set(x - 1.2, 2.1, z + 4.9 * far), 1 - k); toL.lerp(b.set(x + 1.2, 0.6, z - 9), 1 - k); } }
    else if (L.phase === "ride" || recovering) { const w = tall ? 1.25 : 1, go = sstep(0.2, 2.2, L.rideT), away = mix(4.7, 3.75, go) + 0.35 * Math.sin(time * 0.31); toP.set(x + away * 0.93 * w, wy * 0.35 + mix(0.62, tall ? 0.5 : 0.36, go), z + away * mix(0.52, 0.40, go) * w); toL.set(x - (tall ? 0.1 : 0.62), wy + (tall ? 0.72 : 0.86), z - 0.05); if (L.opening) toL.x += clamp((L.x - L.opening.center) * 0.25, -0.4, 0.4); toP.lerp(a.set(x + 3.4, 1.75, z - 3.2 * far), flat); toL.lerp(b.set(x - 0.3, 0.55, z + 0.4), flat); rate = recovering ? 7 : 6; lens = (tall ? 57 : 41) + 3 * Math.min(1, L.boostT * 3); if (recovering && L.fallT > 0.35) { const k = sstep(0.35, 0.86, L.fallT); toP.lerp(a.set(x + 2.6, 1.2, z - 4.4 * far), k); toL.lerp(b.set(x, 0.6, z + 1.2), k); } }
    else if (L.phase === "catch") { if (finalPaddles) { toP.set(x + 3.9 * far, 0.62, z + 2.6 * far); toL.set(x - 0.5, 0.62, z - 1.0); rate = 2.4; } else { toP.set(x + 3.7 * far, 0.70, z + 2.9 * far); toL.set(x - 0.4, 0.55, z - 1.7); rate = 2.4; } lens = tall ? 56 : 41; }
    else if (landed) { toP.set(x + 2.0, 1.6, z - 4.6 * far); toL.set(x + 0.1, 0.85, z + 1.5); }
    else if (L.phase === "fall" || L.phase === "ask" || L.phase === "again" || L.phase === "over") { toP.set(x + 1.6, 1.15, z - 4.3 * far); toL.set(x + 0.1, 0.62, z + 1.5); rate = 2.4; }
    else { let top = 0; for (const w of water.swells) { const g = w.z - toP.z; if (g > -6 && g < 5) top = Math.max(top, w.h * Math.min(1, Math.min(g + 6, 5 - g) / 2.5)); } const dk = L.duckT > 0 || L.todo?.do === "duck" ? 1 : 0; toP.set(x - 1.1 + 0.5 * dk, 1.12 + top * 1.4, z + (4.9 + 0.7 * dk) * far); toL.set(x + 0.9 - 0.7 * dk, 0.55 - 0.25 * dk, z - 8 + 4.5 * dk); lens = tall ? 58 : 43; }
    const floor = water.at(toP.x, toP.z).y; toP.y = Math.max(toP.y, floor + (up ? 0.3 : 0.45));
    if (cut || camP.distanceTo(toP) > 30) { camP.copy(toP); camL.copy(toL); velP.set(0, 0, 0); velL.set(0, 0, 0); fov = lens; }
    else if (dt > 0) { // (a spring without overshoot: no jerk as a shot changes)
      const go = (p: THREE.Vector3, v: THREE.Vector3, to: THREE.Vector3, w: number) => { const e = Math.exp(-w * dt); a.subVectors(p, to); b.copy(v).addScaledVector(a, w).multiplyScalar(dt); v.addScaledVector(b, -w).multiplyScalar(e); p.copy(to).addScaledVector(a.add(b), e); }; go(camP, velP, toP, rate * 1.25); go(camL, velL, toL, rate * 1.5); fov = near(fov, lens, dt, 4); }
    const q = time, m = onBeach || landed ? 0.25 : 1; shake.set(Math.sin(q * 1.1) + 0.5 * Math.sin(q * 2.7 + 1), Math.sin(q * 1.43 + 2) + 0.4 * Math.sin(q * 3.1), Math.sin(q * 0.9 + 4)).multiplyScalar(0.018 * m); cam.position.copy(camP).add(shake); cam.position.y = Math.max(cam.position.y, water.at(cam.position.x, cam.position.z).y + 0.28); cam.lookAt(b.copy(camL).addScaledVector(shake, -0.6)); cam.fov = fov; cam.aspect = aspect; cam.near = 0.08; cam.far = 1200; self.focus = 0; void RIDE_FORWARD;
  }
  return self;
}
