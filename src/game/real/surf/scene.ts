// The surf lesson drawn in the realistic look. The rules and where everything is stay the game's own (src/game/surf/):
// every frame this reads them and puts the sea, the wave, the surfers, their boards and the camera where they say.
import * as THREE from "three";
import { reducedMotion } from "../../quality";
import type { Surf } from "../../surf/Surf";
import { STEP_OFF, type Wave } from "../../surf/logic";
import { AHEAD, sstep, waveHeight, waveReach } from "../../surf/wave";
import { SEA_LEVEL, swell as oldSwell } from "../../water";
import type { Field } from "../person";
import type { Tier } from "../materials";
import { makeBoards, type Deck, type Kind } from "./boards";
import { makeSurfer, type SurferState } from "./rider";
import { Eased, Ride } from "./ride";
import { FAR_OFF, glance } from "../glance";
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
const PEAK = 0.56;
/** The lesson in the water is drawn this much further out than the rules have it (m), all of it alike: the real beach is flat, and a ride should end in knee-deep
 *  water, not on dry sand. */
const OUT = 5.4;

export async function makeSurfScene(T: SurfHostView): Promise<SurfScene> {
  const r = T.renderer, pc = T.tier === "pc", base = T.at;
  const pair = [makeSurfer(r, T.tier, T.woman ? "woman" : "man", base, T.field), makeSurfer(r, T.tier, "coach", base, T.field)];
  const [hero, coach] = await Promise.all(pair).catch((e) => { for (const p of pair) void p.then((s) => s.dispose(), () => {}); throw e; });
  const group = new THREE.Group(); group.name = "surf-lesson"; group.visible = false; T.group.add(group);
  // ---- what the water mirrors: a look round from the lane, once
  const cube = new THREE.WebGLCubeRenderTarget(pc ? 512 : 256, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), sky = { value: cube.texture as THREE.Texture | null }; let looked = false;
  const water = makeSurfWater(r, T.tier, sky, T.scene.fog as THREE.FogExp2, T.group), spray = makeSpray(T.tier, water), boards = makeBoards(r, T.tier, T.scene.environment), leash = boards.leash(2.1), leash2 = boards.leash(1.9); group.add(water.mesh, spray.group, hero.root, coach.root, leash.mesh, leash2.mesh);
  water.shade(hero.own.uniforms as unknown as Record<string, THREE.IUniform>);
  const cb = boards.mesh("coach"); group.add(cb); let rack: THREE.Group | null = null, bm: THREE.Group | null = null, kind: Kind | null = null;
  // Kit keeps the part name on each material and distance variant. Detail
  // changes .visible on small parts (including fins), so mask the draw layer.
  const school: { object: THREE.Object3D; part: string; mask: number }[] = [];
  T.group.getObjectByName("real-town")?.traverse(object => {
    const part = /#surf-(long|short|start)(?:@|$)/.exec(object.name)?.[1];
    if (part) school.push({ object, part, mask: object.layers.mask });
  });
  const borrow = (board: Kind | null, active: boolean) => {
    for (const { object, part, mask } of school) {
      object.layers.mask = active && (part === "start" || part === board) ? 0 : mask;
    }
  };
  const caps = new WeakMap<object, { cap: number; curl: number; ride: number; z: number; v: number; /** short correction for a jump in the rules' crest position */ back: number; rule: number }>(), softX = new Eased(), softZ = new Eased(), turnS = new Eased(), board = new Ride(), hers = new Ride(), me = new V3(), place = new V3(), place2 = new V3(), at = new V3(), at2 = new V3(), rot = new THREE.Euler(0, 0, 0, "YXZ"), rot2 = new THREE.Euler(0, 0, 0, "YXZ"), tail = new V3(), a = new V3(), b = new V3(), step = { left: new V3(), right: new V3(), blend: 0, kl: 0, kr: 0, go: 0, low: 0, arms: 0, free: 0 };
  /* getting off: the board drifts away from under them to the side of the beach's far end, so that they step down on the side their chest looks to (and the camera stands); then it runs on by itself */ const off = { x: 0, run: 0, v: 0, t: 0, /** when the last foot left it, and from where */ upT: 0, from: new V3(), up: false, /** the rings of foam round where the two feet went in: how old, where */ ring: [0, 0], at: [new V3(), new V3()] };
  const st = (): SurferState => ({ prone: 0, stance: 0, crouch: 0, pitch: 0, stroke: 0, wobble: 0, straddle: 0, swim: 0, flip: 0, lean: 0, duck: 0, popT: 9, boost: 0, skid: 0, rail: 0, walk: false, moveSpeed: 0, heading: 0, wet: 0, pose: "stand" }), s1 = st(), s2 = st();
  const roar = new WaveSound(), camMe = new V3(), camP = new V3(), camL = new V3(), toP = new V3(), toL = new V3(), velP = new V3(), velL = new V3(), shake = new V3(); let fov = 50, cut = true, time = 0, wasLogic: object | null = null, ride = 0, up = false, up2 = false,  ebb = 0, land = 0, lane0 = 0, shX = 0, shZ = 0, yawS = 0, offS = 0, wasRec = false, strokes = 0, fallAt = -1, wasDuck = 0, wasPhase = "", glide = 0, tilt = { p: 0, r: 0, y: 0 }, tilt2 = { p: 0, r: 0, y: 0 }, sprayAcc = 0, open = 0, wasT = -1, wet = 0;

  /** A board lying on the water at (x, z), pointing `yaw`: how high, nose down, rolled. */
  const float = (x: number, z: number, yaw: number, len: number) => { const f = Math.sin(yaw), c = Math.cos(yaw), h = len * 0.3, n = water.at(x + f * h, z + c * h), t = water.at(x - f * h, z - c * h), m = water.at(x, z); return { y: (n.y + t.y + m.y) / 3, p: -Math.atan((n.y - t.y) / (2 * h)), r: Math.atan(m.dx * c - m.dz * f) }; };
  const waves = (surf: Surf, dt: number, gx: number, d: number) => {
    const L = surf.logic!, V = surf.view, demo = surf.demonstrating, list: Swell[] = []; /* (after her last word the wave has broken and spends itself in the shallows) */ const spent = (L.phase === "ride" && !L.marks.includes("pending")) || !!L.landingWave; ebb = spent ? Math.min(1, ebb + dt * (0.45 + 0.65 * L.landing)) : 0; let hero: Swell | null = null, best = 1e9, stream = 0, across = 0; water.lane = V.spot.x; water.wide = 48;
    V.waves.forEach((wv, i) => {
      const w: Wave | { d: number; h: number; white: boolean } | undefined = demo ? (i === 0 ? V.demoWave : undefined) : L.waves[i]; if (!w) return; const mine = w === L.ridingWave || w === L.landingWave || (L.phase === "catch" && (w as Wave).yes && !(w as Wave).past) || demo, rule = V.spot.z - OUT + shZ - w.d + AHEAD, h = demo ? (wv.u.uH.value as number) * (wv.u.uFade.value as number) : waveHeight(w.h) * waveReach(w.d + OUT) * sstep(-2.5, 1.5, w.d + OUT - 2) * (w === L.landingWave ? 0.12 : 1 - 0.9 * ebb), rx = demo ? V.coachBoard!.position.x : gx;
      let c = caps.get(w); if (!c) caps.set(w, (c = { cap: w.white && !mine ? 0.6 : -1, curl: rx + (w.white ? -4 : -6), ride: 0, z: rule, v: 0, back: 0, rule }));
      // The rules already bring the wave in stroke by stroke and hold it through
      // "Not yet". Only bridge the jumps on turning and popping up. As the
      // live window opens the tail catches the face, even on an immediate ↑.
      if (dt > 0) {
        const jump = rule - c.rule - c.v * dt;
        if (mine && !demo && Math.abs(jump) > 0.3 && Math.abs(jump) < 14) c.back += jump;
        const pickUp = mine && L.phase === "catch" && L.upOpen;
        const target = pickUp ? Math.min(0, 1.65 - (w.d - d)) : 0;
        c.back = near(c.back, target, dt, pickUp || L.phase === "ride" ? 9 : 3);
      }
      c.rule = rule;
      const z = rule - c.back, gap = w.d + c.back - d;
      if (dt > 0) { c.v = near(c.v, clamp((z - c.z) / dt, 0, 6), dt, 5); c.z = z; }
      const close = mine && (demo || L.phase === "ride" || w === L.landingWave || gap < 4.4); c.ride = near(c.ride, close ? 1 : 0, dt, 1.6);
      const want = demo ? (V.demoT > 1.5 ? 1.6 : 0.2) : mine ? (close ? 2 : sstep(14, 4.5, gap) - 1) : w.white ? 2 : w.d < 13 ? 2 : -1 + 0.75 * sstep(34, 14, w.d); c.cap += clamp(want - c.cap, -1.5 * dt, (mine ? 2.6 : 1.2) * dt);
      const curl = mine ? rx - mix(6, 2.68 + 0.65 * Math.sin(time * 0.47) + 0.3 * Math.sin(time * 1.03 + 2) - 0.35 * (L.phase === "ride" ? L.lean : 0), c.ride) : w.white ? rx + 3.4 + clamp((d - w.d) * 0.5, -9, 5) : rx - 5 + clamp((d - w.d) * 0.4, -4, 5); c.curl = near(c.curl, curl, dt, mine ? 1.5 : 2.5);
      // The last low wave has no overhang. It leaves the board in the wash.
      const cap = mine ? Math.min(c.cap, 2 - 3 * sstep(.12, .72, ebb)) : c.cap;
      const o: Swell = { z, h, curl: c.curl, cap, bend: (wv.u.uShoulder.value as THREE.Vector2).y, peak: PEAK * c.ride }; if (demo) { water.wide = wv.u.uWidth.value; water.lane = wv.mesh.position.x; o.peak = 0.36 * c!.ride; }
      if (o.h > 0.01) { list.push(o); const far = mine ? 0 : Math.abs(w.d - d - 1) + (w.d < d - 2 ? 12 : 0); if (far < best) { best = far; hero = o; } }
      if (mine) { stream = Math.max(stream, c.ride * (4.4 - c.v)); across = Math.max(across, c.ride * (L.phase === "ride" || demo ? 1 : 0.15)); }
    });
    water.ownStream = up && !quiet ? -board.speed * .34 : 0;
    water.spent = sstep(0.05, 0.75, ebb); water.swells = list.slice(0, 4); water.hero = hero; const flat = (L.phase === "ride" || w0(L) ? L.landing : 0); water.stream.x = near(water.stream.x, -(demo ? (up2 ? hers.speed * Math.sin(hers.yaw) : 1.5) : up ? board.speed * Math.sin(board.yaw) : 1.2) * across * (1 - flat), dt, 3); water.stream.y = near(water.stream.y, -stream * (1 - flat), dt, 3);
  };
  const w0 = (L: { landingWave: unknown }) => !!L.landingWave;

  const quiet = reducedMotion();
  const handHeights = [0, 0];
  let framing = 0, portrait = false;
  const self: SurfScene = {
    me, focus: 0, board, water, get on() { return group.visible; },
    show(on) { if (group.visible === on) return; group.visible = on; cut = true; if (!on) { borrow(null, false); roar.stop(); boards.cast(null); wasLogic = null; } },
    update(dt, surf, cam, aspect, H) {
      // Keep the framing through tiny renders while the next picture is being prepared.
      if (H >= 96) portrait = aspect < 1 / 1.15;
      const L = surf.logic!, V = surf.view, S = V.spot, P = V.player, sf = P.surf!, pp = place.copy(P.root.position), tall = portrait; if (L !== wasLogic) { wasLogic = L; cut = true; water.reset(); ride = 0; up = false; strokes = V.strokes; fallAt = -1; wet = 0; }
      if (!looked) { looked = true; const c = new THREE.CubeCamera(0.3, 700, cube), tone = r.toneMapping, t = r.getRenderTarget(); c.position.set(S.x, 1.3, S.z - 6); r.toneMapping = THREE.NoToneMapping; const hid = [water.mesh, spray.group, hero.root, coach.root, cb, leash.mesh, leash2.mesh].map((o) => [o, o.visible] as const); for (const [o] of hid) o.visible = false; T.scene.add(c); if (pc) c.update(r, T.scene); else glance(r, T.scene, c, FAR_OFF, 1); T.scene.remove(c); for (const [o, on] of hid) o.visible = on; r.toneMapping = tone; r.setRenderTarget(t); }
      if (!rack) { rack = boards.rack(S, T.ground); group.add(rack); }
      time += dt; const onBeach = L.phase === "intro" || L.phase === "board" || (L.phase === "over" && L.pose !== "walk"), demo = surf.demonstrating;
      // (stepping off takes the rules half a second; seen, it takes a good one: the learner's next talk has begun by then)
      if ((L.phase === "ride" && L.landing > 0) || (land > 0 && land < 1 && L.phase === "again")) { if (!land) lane0 = S.x - L.x; land = cut ? 1 : Math.min(1, land + dt / 1.45); } else if (L.phase !== "again") land = 0; if (L.phase === "again" && L.pose === "walk" && cut) land = 1; if (onBeach || L.phase === "wait" || L.phase === "catch") { off.x = off.run = off.v = off.t = 0; off.up = false; off.ring[0] = off.ring[1] = 0; } else if (dt > 0 && (land > 0 || (L as unknown as { glideT: number }).glideT > 0)) { off.t += dt; off.x = -1.46 * sstep(.02, .87, off.t) - (off.up ? .17 * sstep(0, 1.15, off.t - off.upT) : 0); /* (free of them it drifts on, clear of their hips) */ }
      const stepping = !onBeach && land > 0 && land < 1, landing = stepping ? land : 0, settled = !stepping && L.landingWave !== null, pose = onBeach ? "walk" : stepping ? "stand" : L.pose;
      // (the rules start and stop at once; what has weight doesn't. All that is seen goes the same little way after them, so that everything keeps its place beside everything else)
      { const gx0 = P.root.position.x, gz0 = P.root.position.z; if (cut || dt === 0 || onBeach || demo || Math.abs(gx0 - softX.x) > 2.5 || Math.abs(gz0 - softZ.x) > 2.5) { softX.set(gx0); softZ.set(gz0); } else { softX.to(gx0, 11, dt); softZ.to(gz0, 11, dt); } shX = softX.x - gx0; shZ = softZ.x - gz0; }
      const out = onBeach ? 0 : OUT - shZ, flat = settled ? 1 : sstep(0, 0.67, landing), release = settled ? 1 : sstep(0.34, 0.74, landing); /* (the board slides away under the foot that pushes off) */
      pp.z -= out; pp.x += shX; const d = L.d, gx = S.x - L.x + shX; if (L.phase !== wasPhase) { if (L.phase === "wait" && wasPhase === "again") { cut = true; water.reset(); } if (wasPhase === "board") cut = true; wasPhase = L.phase; }
      ride = near(ride, pose === "stand" && !off.up ? 1 : 0, dt, off.up ? 9 : 5); /* (the camera stays with the learner, not with the board that runs on) */ me.set(up ? mix(pp.x, board.p.x, ride) : pp.x, 0, up ? mix(pp.z, board.p.z, ride) : pp.z); water.rider = gx; { const o = L.phase === "ride" ? L.opening : null, g = L.phase === "ride" ? L.clearedOpening : null; open = o ? near(open, 1, dt, 7) : 0; water.gate = o ? { x: S.x + shX - o.center, half: o.half, k: open } : null; water.gone = g ? { x: S.x + shX - g.center, half: g.half, k: Math.min(1, L.boostT / 0.3) } : null; } waves(surf, dt, gx, d); water.update(dt, me);
      wet = onBeach ? 0 : Math.min(1, wet + dt * (pose === "swim" || L.duckT > 0 ? 3 : 0.25)); boards.wet.value = onBeach ? 0 : 1;
      // ---- the learner's board
      // The three choices are set up on the teaching beach for the
      // conversation only. The selected board now lies at their feet.
      rack.visible = onBeach;
      const want = L.board;
      borrow(want, true);
      if (want !== kind) {
        if (kind) rack.getObjectByName("surfboard-" + kind)!.visible = true;
        if (want) rack.getObjectByName("surfboard-" + want)!.visible = false;
        if (bm) group.remove(bm);
        bm = want ? boards.mesh(want) : null;
        if (bm) group.add(bm);
        kind = want;
      }
      const old = L.board ? V.boards.get(L.board) : null, W0 = water.at(pp.x, pp.z), oldSea = SEA_LEVEL + oldSwell(pp.x, pp.z, wasT < 0 ? 0 : wasT); void oldSea; let thick = 0.09, gY = T.ground(pp.x, pp.z);
      const dip = L.duckT > 0 ? Math.sin(Math.PI * clamp(1 - L.duckT, 0, 1)) : 0;
      if (bm && old) {
        const D = bm.userData.deck as Deck, flatOn = !onBeach && (pose === "prone" || pose === "duck" || pose === "sit"); let yaw = onBeach ? Math.PI / 2 + 0.12 : old.rotation.y; if (flatOn) { /* (turned by hand and foot: it gathers way and comes to rest) */ const w = yaw + Math.round((yawS - yaw) / 6.28319) * 6.28319; if (cut || dt === 0) turnS.set(w); else turnS.to(w, 5.5, dt); yaw = yawS = turnS.x; } else { yawS = yaw; turnS.set(yaw); } let bx = old.position.x + shX + (onBeach ? 0.05 : 0), bz = old.position.z - out - (onBeach ? 1.15 : 0); thick = D.thick; if (pose === "stand") { bx = (land > 0 ? lane0 : S.x - L.x) + shX + off.x; bz = pp.z; } if (flatOn) { const w = pose === "sit" ? 0.2 : -0.35; offS = cut || dt === 0 ? w : near(offS, w, dt, 3.6); bx = pp.x + Math.sin(yaw) * offS; bz = pp.z + Math.cos(yaw) * offS; } if (off.t > 0 && !onBeach && !flatOn && pose !== "swim") { /* (pushed off by the foot that leaves last it runs on, slows down, and stops where its nose finds the sand) */ if (off.up && dt > 0) { const n = D.len * 0.5, nx = bm.position.x + Math.sin(bm.rotation.y) * n, nz = bm.position.z + Math.cos(bm.rotation.y) * n, deep = water.at(nx, nz).y - T.ground(nx, nz); off.v *= Math.exp(-dt * (0.95 + 7 * sstep(0.16, 0.05, deep))); off.run += off.v * dt; } if (settled && pose === "walk") { bx = pp.x + STEP_OFF + off.x; bz = pp.z; } yaw = mix(yaw, -0.16, release); bx += Math.sin(yaw) * off.run; bz += Math.cos(yaw) * off.run; }
        else if (pose === "walk" && !onBeach && !cut && dt > 0) { bx = near(bm.position.x, bx, dt, 2.6); bz = near(bm.position.z, bz, dt, 2.6); yaw = near(bm.rotation.y, yaw, dt, 2.6); } if (pose === "swim") { /* (it shoots out from under them, away from where they fall) */ const k = sstep(0, 0.55, L.fallT); bx -= 2.5 * k; bz -= 0.5 * k; } const f = float(bx, bz, yaw, D.len); let y = f.y, p = f.p, q = f.r, quick = 14;
        if (onBeach) { /* (on the sand in front of the two of them) */ } const riding = pose === "stand" && !settled; if (!riding) up = false;
        if (riding) { /* (ride.ts) */ if (!up) { up = true; board.from(bm.position.x, tilt.y, bm.position.z, bm.rotation.y, tilt.p, tilt.r, bx, bz); } board.step(cut ? 0.3 : dt, { x: bx, z: bz, t: L.rideT, lean: L.lean, crouch: L.crouch, pitch: L.pitch, boost: L.boostT / 0.6, skid: L.skidT / 0.25, rail: L.rail, wobble: L.wobble, flat, yaw: mix(old.rotation.y, -0.16, release), spent: ebb, deck: D as Deck, at: water.at, time }); y = board.p.y; p = board.pitch; q = board.roll; if (landing > 0) y = Math.max(y, T.ground(bx, bz) + 0.02); }
        else if (pose === "prone" || pose === "duck") { y -= 0.05; p = f.p * 0.9 - 0.035; if (dip > 0) { y -= dip * 0.72; p += dip * 0.5 * (L.duckT > 0.5 ? 1 : -0.45); } }
        else if (pose === "sit") { y -= 0.075; p = f.p * 0.7 - 0.13; q *= 0.6; }
        else if (pose === "walk") { y = onBeach ? T.ground(bx, bz) + 0.03 : Math.max(T.ground(bx, bz) + 0.02, f.y - 0.05); p *= onBeach ? 0 : 0.8; q *= onBeach ? 0 : 0.8; }
        else { y -= 0.05; const k = sstep(0.05, 0.75, L.fallT), roll = old.rotation.z; q = mix(roll, q, k) + 1.1 * Math.sin(Math.PI * sstep(0, 0.6, L.fallT)); }
        if (off.up && !onBeach) { const w = off.t - off.upT; q += 0.085 * Math.sin(4.3 * w) * Math.exp(-0.9 * w); p += 0.035 * Math.sin(3.1 * w + 0.7) * Math.exp(-0.9 * w); } /* (free of the weight it rocks) */
        if (!riding) q = clamp(q, -1.2, 1.2); const sn = cut || dt === 0 || riding; tilt.p = sn ? p : near(tilt.p, p, dt, quick); tilt.r = sn ? q : near(tilt.r, q, dt, quick); tilt.y = sn ? y : near(tilt.y, y, dt, quick * 1.4); if (riding) bm.position.copy(board.p).setY(y); else bm.position.set(bx, tilt.y, bz); bm.rotation.set(tilt.p, riding ? board.yaw : yaw, tilt.r, "YXZ"); bm.updateMatrixWorld(true);
      }
      // ---- the learner
      Object.assign(s1, { prone: sf.prone, stance: stepping ? 1 - 0.85 * sstep(0.10, 0.74, land) : sf.stance, crouch: sf.crouch, pitch: sf.pitch, stroke: V.stroke, wobble: sf.wobble, straddle: sf.straddle, swim: P.swim ?? 0, flip: P.flip ?? 0, lean: L.lean, duck: dip, popT: V.popT, boost: L.boostT / 0.6, skid: L.skidT / 0.25, rail: L.rail, walk: pose === "walk", moveSpeed: 0, heading: surf.heading, wet, pose, water: W0.y, ride: up ? { turn: board.turning, speed: board.speed, fall: board.fall, t: L.rideT, lead: board.lead } : undefined, cuff: !!bm && !onBeach, fast: L.upOpen ? 1 : 0, easy: L.phase === "catch" && !L.upOpen }); if (s1.fast) glide = Math.max(glide, 0.3);
      const floor = pose === "walk" || landing > 0; at.set(pp.x, floor ? gY : W0.y + (pp.y - (SEA_LEVEL + oldSwell(pp.x, pp.z, 0))), pp.z); rot.copy(P.root.rotation as THREE.Euler);
      if (landing > 0 && bm) {
        // The front foot clears the rail first. The board keeps going under the back foot.
        const lead = sstep(.035, .35, landing), last = sstep(.126, .48, landing);
        const plant = (o: THREE.Vector3, dz: number, sx: number, sz: number, k: number, up: number) => {
          a.set(0, thick, dz);
          bm!.localToWorld(a);
          const rear = o === step.left;
          if (rear && off.up) a.copy(off.from);
          const x = lane0 + sx, z = S.z - out - L.shoreStop + sz;
          const across = sstep(0, .78, k), down = sstep(rear ? .10 : .28, 1, k);
          o.set(mix(a.x, x, across), mix(a.y, T.ground(x, z), down) + up * Math.sin(Math.PI * sstep(0, .8, k)), mix(a.z, z, across));
        };
        plant(step.right, .37, -.37, .17, lead, .076);
        plant(step.left, -.2, -.70, -.16, last, .058);
        if (last > 0 && !off.up) {
          off.up = true; off.v = 1.38; off.run = 0; off.upT = off.t;
          a.set(0, thick, -.2);
          bm.localToWorld(a);
          off.from.copy(a);
        }
        // Each foot stirs up one splash as it goes in.
        for (const [was, now, o, n] of [[step.kr, lead, step.right, 70], [step.kl, last, step.left, 46]] as const) {
          if (was >= .56 || now < .56 || dt <= 0) continue;
          b.set(o.x, water.at(o.x, o.z).y + .02, o.z);
          spray.burst(b, a.set(.32, 2.35, .28), n * 3, { spread: .5, size: .024, life: .53, box: .14 });
          spray.burst(b, a.set(.1, 1.7, .1), n * .33, { spread: .82, size: .10, life: .47, mist: .78, box: .22 });
          const w = o === step.right ? 0 : 1;
          off.ring[w] = 1e-3; off.at[w].copy(b);
        }
        step.blend = sstep(0, .12, landing);
        step.kr = lead; step.kl = last;
        step.go = sstep(.04, .46, landing);
        step.low = sstep(.21, .39, landing) * (1 - sstep(.49, .81, landing));
        step.arms = .78 * sstep(.04, .43, landing) + .22 * sstep(.54, .93, landing);
        step.free = sstep(.04, .23, landing) * sstep(.95, .55, landing);
        s1.step = step;
      } else {
        s1.step = undefined; step.kr = step.kl = 0;
      }
      hero.look = null; if (onBeach) hero.look = coach.head; else if (demo) hero.look = coach.head; else if (L.phase === "wait" || L.phase === "again") hero.look = null; else if (pose === "stand" && L.opening) hero.look = a.set(Math.max(S.x + shX - L.opening.center + 5.2, me.x + 4), 1.35, pp.z - 1.9).clone();
      hero.wind.set(up ? water.stream.x * 1.0 : 0.6, 0, up ? -1.6 : 0.3); hero.update(dt, s1, at, rot, bm && pose !== "swim" && !(pose === "walk") ? bm : null, thick, cam, H);
      // ---- the instructor
      const c = surf.coach!, cs = c.surf!, cp = place2.copy(c.root.position), ob = V.coachBoard!; cp.z -= out; cb.visible = !onBeach; const f2 = float(cp.x, cp.z, c.root.rotation.y, 2.3); let y2 = f2.y - 0.07, p2 = f2.p * 0.7 - 0.12, r2 = f2.r * 0.6; if (demo) { const up = cs.stance; y2 = f2.y + mix(-0.05, -0.02, up); p2 = f2.p * 0.86; r2 = f2.r * 0.7 * up + 0.12 * Math.sin(c.root.rotation.z * 3) * up; } const herT = V.demoT - 1.5, herLean = Math.sin((herT / 4.1) * Math.PI * 2) * 0.55 * sstep(0.9, 1.6, herT); if (demo && surf.demoState !== "paddle") { if (!up2) { up2 = true; hers.from(cb.position.x, tilt2.y, cb.position.z, cb.rotation.y, tilt2.p, tilt2.r, ob.position.x, ob.position.z - out); } hers.step(dt, { x: ob.position.x, z: ob.position.z - out, t: herT, lean: herLean, crouch: 0.25 * sstep(1.6, 2.2, herT) * sstep(3.4, 2.8, herT), pitch: 0, boost: 0, skid: 0, rail: 0, wobble: 0, flat: sstep(3.9, 4.6, herT), yaw: ob.rotation.y, spent: sstep(3.3, 4.3, herT), deck: cb.userData.deck as Deck, at: water.at, time: time + 5 }); } else up2 = false; const sn2 = cut || dt === 0; tilt2.p = sn2 ? p2 : near(tilt2.p, p2, dt, 14); tilt2.r = sn2 ? r2 : near(tilt2.r, r2, dt, 14); tilt2.y = sn2 ? y2 : near(tilt2.y, y2, dt, 18); cb.position.set(ob.position.x, tilt2.y, ob.position.z - out); cb.rotation.set(tilt2.p, ob.rotation.y, tilt2.r, "YXZ"); if (up2) { cb.position.copy(hers.p); cb.rotation.set(hers.pitch, hers.yaw, hers.roll, "YXZ"); tilt2.p = hers.pitch; tilt2.r = hers.roll; tilt2.y = hers.p.y; } cb.updateMatrixWorld(true);
      Object.assign(s2, { prone: cs.prone, stance: cs.stance, crouch: cs.crouch, stroke: cs.stroke, straddle: cs.straddle, popT: demo ? Math.max(0, V.demoT - 1.5) : 9, walk: onBeach, heading: c.root.rotation.y, wet: onBeach ? 0 : 0.7, water: f2.y, talk: (c as unknown as { mouthOpen?: number }).mouthOpen ?? 0, pose: onBeach ? "walk" : demo ? (surf.demoState === "paddle" ? "prone" : "stand") : "sit", lean: demo ? herLean * cs.stance : 0, ride: up2 ? { turn: hers.turning, speed: hers.speed, fall: hers.fall, t: herT, lead: hers.lead } : undefined, cuff: !onBeach });
      at2.set(cp.x, onBeach ? T.ground(cp.x, cp.z) : f2.y, cp.z); rot2.copy(c.root.rotation as THREE.Euler); coach.wind.set(up2 ? water.stream.x : 0.6, 0, up2 ? -1.6 : 0.3); coach.look = demo ? null : hero.head; coach.update(dt, s2, at2, rot2, onBeach ? null : cb, 0.09, cam, H);
      const tie = (l: typeof leash, o: THREE.Group | null, who: typeof hero, on: boolean, wy: number) => { l.mesh.visible = on && !!o; if (o && on) { tail.copy((o.userData.deck as { tail: THREE.Vector3 }).tail); o.localToWorld(tail); const w = water.at(tail.x, tail.z); void wy; l.update(dt, tail, who.ankle, w.y, { board: o, flow: water.stream, slope: w }); } }; tie(leash, bm, hero, !onBeach && pose !== "walk", W0.y); tie(leash2, cb, coach, !onBeach, f2.y);
      splashes(surf, dt, pose, demo, landing); water.placeBoards(); wasT = time;
      spray.uniforms.uLens.value = up && !quiet && L.phase === "ride" ? L.rideT - .81 : -1;
      film(surf, dt, cam, aspect, tall, onBeach, demo, pose, flat); spray.update(dt, cam, H, 1); cut = false; { let best = 0, white = 0; for (const w of water.swells) { const k = Math.min(1, w.h / 1.2) * Math.exp(-Math.abs(w.z - me.z) / 9); if (k > best) { best = k; white = clamp((w.cap + 0.2) / 1.2, 0, 1); } } b.set(water.hero ? water.hero.curl - 2 : me.x, 0.8, water.hero?.z ?? me.z - 20).project(cam); if (dt > 0) roar.update(dt, onBeach ? 0.18 : Math.max(0.12, best), white, b.z < 1 ? clamp(b.x, -1, 1) : 0); }
    },
    shadows() { hero.shadow(r); boards.cast(hero.own); coach.shadow(r); },
    dispose() { borrow(null, false); roar.stop(); group.removeFromParent(); hero.dispose(); coach.dispose(); boards.dispose(); water.dispose(); spray.dispose(); cube.dispose(); },
  };
  /** Water thrown about, and the foam it leaves. */
  function splashes(surf: Surf, dt: number, pose: string, demo: boolean, landing: number) {
    const L = surf.logic!, V = surf.view, U = water.stream, list = water.splats; list.length = 0; water.boards.length = 0; const cut2 = (o: THREE.Group, k: number, lean: number) => { const D = o.userData.deck as Deck; water.boards.push({ paint: D.paint, rail: D.rail, x: o.position.x, z: o.position.z, yaw: o.rotation.y, len: D.len, wid: D.wid, k, lean, y: o.position.y, pitch: o.rotation.x, roll: o.rotation.z }); }; if (bm && pose !== "walk" && pose !== "swim") cut2(bm, pose === "stand" ? 1.1 * (1 - landing) : pose === "prone" ? 0.2 + 0.5 * glide : 0, pose === "stand" ? clamp(board.load + L.skidT * 3 * L.rail, -1, 1) : 0); if (cb.visible) cut2(cb, demo && V.demoT > 1.4 && V.demoT < 5.6 ? 1.1 : 0, hers.load); if (dt <= 0) return; sprayAcc += dt;
    for (const w of [0, 1]) if (off.ring[w] > 0 && off.ring[w] < 0.8) { const o = off.at[w], g = (off.ring[w] += dt), r = 0.10 + 0.62 * Math.sqrt(g), k = 0.95 * sstep(0.8, 0.2, g); for (let i = 0; i < 3; i++) { /* (six at a time are drawn, and the sheet remembers them: they go round) */ const q = i * 2.094 + g * 41 + w * 0.4; list.push({ x: o.x + Math.cos(q) * r, z: o.z + Math.sin(q) * r, r: 0.17 + 0.06 * g, k: k * (0.55 + 0.45 * Math.sin(i * 2.3 + w)) }); } }
    /** `load`: which rail works, and how hard (-1 to 1; 1: the one in the wave) */
    const wake = (o: THREE.Group, load: number, k: number, yaw: number, v: number) => {
      const { len, wid } = o.userData.deck as Deck;
      const sd = load < 0 ? -1 : 1, hard = Math.min(1, Math.abs(load));
      const fx = Math.sin(yaw), fz = Math.cos(yaw), sx = fz * sd, sz = -fx * sd;
      const fast = clamp(v / 4.5, .3, 1.26), bite = hard * fast;
      // The wake starts at the wet corner of the tail and follows the water up the face.
      a.set(.23 * wid * load, 0, -len * .46); o.localToWorld(a);
      list.push({ x: a.x, z: a.z, r: (pc ? .158 : .19) + .09 * hard, k: (.64 + .25 * hard) * k });
      a.set(sd * wid * .45, 0, -len * .26); o.localToWorld(a);
      list.push({ x: a.x, z: a.z, r: pc ? .115 : .16, k: (.25 + .6 * hard) * k });
      for (let n = Math.floor(sprayAcc / 0.016); n > 0; n--) {
        // A low sheet at the rail. In a turn the outer drops of the fan fly highest.
        const arc = .5 + .5 * Math.sin(time * 31 + n * 2.4);
        a.set(sd * wid * .47, .04, len * (.10 - .45 * arc)); o.localToWorld(a);
        at2.set(sx * (.7 + bite) - fx, .75 + bite, sz * (.7 + bite) - fz).multiplyScalar(fast);
        spray.burst(a, at2, (12 + 15 * hard) * k, { spread: .26, size: .017, life: .38, mist: .05, box: .065 });
        if (bite > .12) {
          a.set(sd * wid * .40, .044, -len * (.24 + .18 * arc)); o.localToWorld(a);
          const face = water.at(a.x, a.z);
          a.y = Math.max(a.y, Math.min(a.y + .13, face.y + .045));
          const normal = b.set(-face.dx, 1, -face.dz).normalize();
          for (let j = 0; j < 3; j++) {
            const out = (.75 + .34 * j) * (1.16 + 2.58 * bite), back = 2.56 - .63 * j;
            at2.set(sx * out - fx * back + U.x * .21, (.75 + .19 * j) * (1.28 + 2.3 * bite), sz * out - fz * back + .25);
            // A steep face kicks spray back out. It cannot fly straight through the wave.
            at2.addScaledVector(normal, Math.max(0, 1.54 + 1.17 * bite - at2.dot(normal)));
            spray.burst(a, at2, (5 + 13 * bite) * k, { spread: .15, size: .021 + .012 * bite, life: .63, mist: .09, box: .055 });
          }
          spray.burst(a, at2.multiplyScalar(.78), 5 * bite * k, { spread: .28, size: .119, life: .49, mist: .95, box: .1 });
        }
      } };
    if (pose === "stand" && bm && landing < 0.5) wake(bm, clamp(board.load * 1.1 + board.turning * .19 + L.skidT * 3 * L.rail, -1, 1), 1 - landing * 2, bm.rotation.y, board.speed); if (demo && V.demoT > 1.5 && V.demoT < 5.4) wake(cb, clamp(hers.load + 0.25, -1, 1), 1, cb.rotation.y, hers.speed);
    if (V.strokes !== strokes) { strokes = V.strokes; glide = .5; }
    glide = Math.max(0, glide - dt);
    if (pose === "prone" && !L.duckT) {
      for (let i = 0; i < 2; i++) {
        const h = i ? hero.hands.r : hero.hands.l, y = water.at(h.x, h.z).y;
        const before = handHeights[i], d = handHeights[i] = h.y - y;
        if (d < .024 && list.length < 5) list.push({ x: h.x, z: h.z, r: .13, k: .38 });
        if (d < .024 && before >= .024 && before - d > dt * .12) {
          b.copy(h).setY(y);
          a.set(-Math.sin(surf.heading) * .8, 1.4, -Math.cos(surf.heading) * .8);
          spray.burst(b, a, 68, { spread: .44, size: .021, life: .44, box: .11 });
          glide = .43;
        }
      }
    }
    if (pose === "prone" && bm && glide > 0) { b.set(0, 0, -1.1); bm.localToWorld(b); list.push({ x: b.x, z: b.z, r: 0.22, k: 0.5 }); }
    const dk = L.duckT > 0 ? 1 - L.duckT : 0; if (wasDuck < 0.12 && dk >= 0.12) { b.copy(hero.head).setY(water.at(hero.head.x, hero.head.z).y); spray.burst(b, a.set(0, 1.9, -0.6), 80, { spread: 0.7, size: 0.04, life: 0.6, box: 0.35 }); } if (wasDuck < 0.86 && dk >= 0.86) { b.copy(hero.head).setY(water.at(hero.head.x, hero.head.z).y); spray.burst(b, a.set(0, 2.2, -0.5), 110, { spread: 0.6, size: 0.035, life: 0.7, box: 0.3 }); } if (dk > 0.1 && bm) list.push({ x: bm.position.x, z: bm.position.z, r: 0.75, k: 0.8 }); wasDuck = dk;
    if (pose === "swim") { if (fallAt < 0) { fallAt = 0; } const t0 = fallAt; fallAt = Math.max(fallAt + 1e-6, L.fallT); b.set(hero.head.x, water.at(hero.head.x, hero.head.z).y, hero.head.z); for (const [when, n, up] of [[0.20, 300, 3.6], [0.32, 200, 2.6], [0.5, 60, 1.5], [1.35, 60, 1.4]] as const) if (t0 < when && fallAt >= when) spray.burst(b, a.set(U.x * 0.15, up, 0.4), n, { spread: 0.75, size: 0.05, life: 0.8, mist: 0.18, box: 0.4 }); if (fallAt > 0.2 && fallAt < 1.9) list.push({ x: b.x, z: b.z, r: 0.95, k: 0.95 }); else if (fallAt > 1.9) list.push({ x: b.x, z: b.z, r: 0.4, k: 0.35 }); } else fallAt = -1;
    if (sprayAcc > 0.016) sprayAcc %= 0.016;
  }
  /** Where the film's camera stands: from the game's own places, but lower and closer, as a cameraman in the water would. */
  function film(surf: Surf, dt: number, cam: THREE.PerspectiveCamera, aspect: number, tall: boolean, onBeach: boolean, demo: boolean, pose: string, flat: number) {
    const L = surf.logic!, S = surf.view.spot, x = me.x, z = me.z, B = surf.beach, far = tall ? 1.35 : 1, C = surf.cam, wy = water.at(x, z).y; let rate = C.rate, lens = tall ? 62 : 50; const recovering = pose === "swim" && L.fallT >= 0 && L.fallT < 0.64, finalPaddles = L.phase === "catch" && (L.todo?.do !== "paddle" || (L.todo.left ?? 0) <= 2), landed = L.phase === "again" && pose === "walk", riding = L.phase === "ride" || (L.phase === "again" && land > 0 && land < 1);
    if (onBeach) { const mx = tall ? S.x - 0.5 : S.x - 0.1; toP.set(mx + 0.2, 1.45, B.z - 4.9 * far); toL.set(mx, tall ? 0.98 : 1.12, B.z + 1.5); lens = tall ? 56 : 44; }
    else if (demo) { const h = cb.position, g = sstep(1.7, 3.4, surf.view.demoT); toP.set(h.x + mix(4.4, 3.7, g) * far, mix(0.75, 0.5, g) + 0.3 * Math.max(0, h.y), h.z + mix(2.6, 1.7, g) * far); toL.set(h.x - (tall ? 0.05 : 0.5), h.y + 0.75, h.z - 0.2); rate = tall ? 8 : 5.5; lens = tall ? 57 : 42; const k = 1 - sstep(5.6, 6.4, surf.view.demoT); if (k < 1) { toP.lerp(a.set(x - 1.2, 2.1, z + 4.9 * far), 1 - k); toL.lerp(b.set(x + 1.2, 0.6, z - 9), 1 - k); } }
    else if (riding || recovering) {
      // From the seaward shoulder, as in Surf.frame. The learner's left is
      // +world X. From the beach the very same opening reads as a right turn.
      const w = tall ? 1.24 : 1, go = sstep(.2, 1.8, L.rideT);
      const distance = mix(5.45, 4.85, go) * w;
      const surface = bm && !recovering ? bm.position.y : wy;
      toP.set(x + distance, 2.05 + .62 * surface, z - distance * .54);
      toL.set(x - .25, surface + .74, z + .18);
      if (L.opening) toL.x += clamp((L.x - L.opening.center) * .25, -.4, .4);
      toP.lerp(a.set(x + 4.52 * w, 1.55, z - 2.56 * far), flat);
      toL.lerp(b.set(x - .53, .69, z + .59), flat);
      rate = tall ? 9 : 7;
      lens = (tall ? 56 : 40) + 3 * Math.min(1, L.boostT * 3) + 4 * sstep(0, .22, land) * sstep(1, .8, land);
      if (recovering) {
        const c = hero.root.position;
        toP.set(x + 5 * w, 2.6, z - 2.7 * w);
        toL.set(mix(x, c.x, .7) - .2, mix(wy, c.y, .6) + .2, mix(z, c.z, .7));
        rate = 5;
      }
    }
    else if (L.phase === "catch") {
      // Keep the wave in view through the last strokes. Lift the eye over
      // the crest as it reaches the tail and stay on this side for the pop.
      const distance = (finalPaddles ? 5 : 5.4) * far;
      toP.set(x + distance, 2.05 + .55 * wy, z - distance * .42);
      toL.set(x, wy + .45, z - (finalPaddles ? .22 : .8));
      rate = 4;
      lens = tall ? 58 : 42;
    }
    else if (landed) { toP.set(x + 1.7, 0.95, z - 3.9 * far); toL.set(x + 0.05, 0.72, z + 1.5); lens = tall ? 58 : 42; }
    else if (L.phase === "fall" || L.phase === "ask" || L.phase === "again" || L.phase === "over") { toP.set(x + 1.6, 1.15, z - 4.3 * far); toL.set(x + 0.1, 0.62, z + 1.5); rate = 2.4; }
    else { let top = 0; for (const w of water.swells) { const g = w.z - toP.z; if (g > -6 && g < 5) top = Math.max(top, w.h * Math.min(1, Math.min(g + 6, 5 - g) / 2.5)); } const dk = L.duckT > 0 || L.todo?.do === "duck" ? 1 : 0; toP.set(x - 1.1 + 0.5 * dk, 1.12 + top * 1.4, z + (4.9 + 0.7 * dk) * far); toL.set(x + 0.9 - 0.7 * dk, 0.55 - 0.25 * dk, z - 8 + 4.5 * dk); lens = tall ? 58 : 43; }
    /* (it is held by somebody who rides along: most of the way it goes with the learner at once, the rest a moment late) */ if (up && !cut) { const k = tall ? 0.88 : 0.72; a.set(x - camMe.x, 0, z - camMe.z); if (a.length() < 0.6) { camP.addScaledVector(a, k); camL.addScaledVector(a, k + 0.06); } } camMe.set(x, 0, z); const floor = water.at(toP.x, toP.z).y; toP.y = Math.max(toP.y, floor + (up ? 0.3 : 0.45));
    const next = wasRec && !recovering; wasRec = recovering; if (cut || next || camP.distanceTo(toP) > 30) { camP.copy(toP); camL.copy(toL); velP.set(0, 0, 0); velL.set(0, 0, 0); fov = lens; }
    else if (dt > 0) { // (a spring without overshoot: no jerk as a shot changes)
      const go = (p: THREE.Vector3, v: THREE.Vector3, to: THREE.Vector3, w: number) => { const e = Math.exp(-w * dt); a.subVectors(p, to); b.copy(v).addScaledVector(a, w).multiplyScalar(dt); v.addScaledVector(b, -w).multiplyScalar(e); p.copy(to).addScaledVector(a.add(b), e); }; go(camP, velP, toP, rate * 1.25); go(camL, velL, toL, rate * 1.5); fov = near(fov, lens, dt, 4); }
    const q = time, m = quiet ? 0 : onBeach || landed ? .25 : 1; shake.set(Math.sin(q * 1.1) + 0.5 * Math.sin(q * 2.7 + 1), Math.sin(q * 1.43 + 2) + 0.4 * Math.sin(q * 3.1), Math.sin(q * 0.9 + 4)).multiplyScalar(0.018 * m); cam.position.copy(camP).add(shake); cam.position.y = Math.max(cam.position.y, water.at(cam.position.x, cam.position.z).y + 0.28); b.copy(camL).addScaledVector(shake, -0.6);
    // Keep the rider and the working rail beside the answers.
    const action = !recovering && !demo && (riding || L.phase === "catch" || landed);
    if (action && bm && !landed) {
      a.copy(bm.position); a.y += riding ? .73 : .38;
      b.lerp(a, (tall ? .81 : .48) * (1 - flat));
    }
    cam.lookAt(b);
    // The live stage already applies a portrait view offset. Leave room
    // above for the cue and below for the pad. Desktop answers sit on the
    // right, while the illustrated steering card is on the left.
    const tilt = tall ? (demo ? 0 : riding ? .096 : .135) : action ? .075 : 0;
    const frame = tall ? tilt : action && !L.choice && !landed ? .195 : -.13;
    framing = cut ? frame : near(framing, frame, dt, 6);
    if (tall) cam.rotateX(framing);
    else { cam.rotateY(framing); cam.rotateX(tilt); }
    cam.fov = fov; cam.aspect = aspect; cam.near = 0.08; cam.far = 1200; self.focus = 0;
  }
  return self;
}
