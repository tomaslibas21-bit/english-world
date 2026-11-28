import * as THREE from "three";
import type { Look } from "../../content/npcs";
import { Character } from "../characters/Character";
import { addGull } from "../world/gull";
import { addIslandTower, addLighthouse } from "../world/lighthouseTower";
import { isPhoneDevice, richFx } from "../quality";
import { BEATS, CATCH_TRAVEL, filmRect, type FilmRect, type HandoffPose } from "./program";
import { boxGeo, colourMerge } from "../world/util";

type Parts = [THREE.BufferGeometry, THREE.ColorRepresentation][];
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const ramp = (t: number, from: number, to: number) => THREE.MathUtils.smoothstep(t, from, to);
const arc = (u: number) => 4 * u * (1 - u);
const watchHeight = (t: number) => 2.17 + 0.10 * Math.cos(t * 2.1);
const AUTOPLAY: HandoffPose = { side: 0, aim: 0 };
const TOSS_HEIGHT = 0.87, HANG_LIFT = 0.19;
const HANG_HEIGHT = TOSS_HEIGHT * arc((BEATS.catchReady - BEATS.toss) / (BEATS.catch - BEATS.toss)) + HANG_LIFT;
const CATCH_X = 0.68;
const DOWN = new THREE.Vector3(0, -1, 0);
const TOWER_X = 2.4;
const RUN_FROM = -4.5, RUN_TO = 5, JUMP_WIDTH = 1.65;
const crateXs = BEATS.hurdleLandings.map(t =>
  mix(RUN_FROM, RUN_TO, (t - BEATS.crates) / (BEATS.turn - BEATS.crates)) - JUMP_WIDTH / 2);
const keeperLook: Look = {
  skin: "#d3a07f", hair: { style: "short", color: "#bfc1be" },
  acc: ["beard"], top: "#145350", bottom: "#71604e", shoes: "#374548",
  height: 1.02, build: 1.08, face: { lines: true },
};

function wharf(): Parts {
  const parts: Parts = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    parts.push([boxGeo(w, h, d, x, y, z), color]);
  box(180, 0.1, 74, 0, -0.84, -9, "#20A9AD");
  for (let i = -24; i <= 24; i++) {
    box(0.58, 0.19, 2.8, i * 0.6, -0.095, 0, i % 3 ? "#c89459" : "#b28555");
    if (i % 4 === 0) box(0.18, 1.4, 0.22, i * 0.6, -0.65, 1.18, "#6c5347");
  }
  for (let i = 0; i < 44; i++) {
    box(0.35 + i % 5 * 0.24, 0.01, 0.085, (i * 11 % 41) - 20, -0.775, -2 - i * 7 % 13, "#bcdfce");
  }
  for (let i = -10; i <= 10; i++) {
    // Low islands and mangroves break the horizon.
    const x = i * 3.7;
    parts.push([new THREE.IcosahedronGeometry(1).scale(3.9, 0.7 + Math.cos(i) * 0.3, 1.9)
      .translate(x, -0.72, -27), "#799591"]);
    for (const j of [-1, 0, 1]) parts.push([new THREE.OctahedronGeometry(1).scale(0.65, 0.5 + 0.15 * Math.cos(i + j), 0.65)
      .translate(x + j * 0.63, 0.26, -27), "#4e7970"]);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i ? i * 3.5 : 0.45, z = i ? -1.23 : -0.62;
    box(0.16, 0.58, 0.18, x, 0.18, z, "#895e44");
    box(0.19, 0.09, 0.21, x, 0.43, z, "#ecd8b2");
  }
  // A fishing panga with a raised bow, a pale gunwale and an outboard at the stern.
  const panga = new THREE.SphereGeometry(1, 8, 4);
  const hull = panga.getAttribute("position");
  for (let i = 0; i < hull.count; i++) hull.setY(i, Math.min(0.4, hull.getY(i)) + 0.35 * Math.max(0, hull.getX(i)));
  panga.computeVertexNormals();
  parts.push([panga.scale(1.42, 0.34, 0.47).translate(-2.7, -0.61, -10), "#4b9294"]);
  box(2.04, 0.05, 0.70, -2.78, -0.47, -10, "#f3e6c8");
  box(0.21, 0.32, 0.22, -4.02, -0.48, -10, "#414e50");
  const x = 8.1, z = -8;
  parts.push([new THREE.SphereGeometry(1, 8, 4).scale(1.42, 0.34, 0.53).translate(x, -0.65, z), "#b74b3d"]);
  box(0.055, 2.3, 0.055, x, 0.54, z, "#8a6951");
  const sail = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([
    x + 0.10, -0.27, z, x + 1.07, -0.27, z, x + 0.10, 1.61, z,
  ], 3));
  parts.push([sail, "#fff0c1"]);
  return parts;
}

function lighthouse(): Parts {
  const parts: Parts = [];
  const tower = (g: THREE.BufferGeometry, color: string) => parts.push([g.scale(0.19, 0.19, 0.19).translate(TOWER_X, -0.82, -15), color]);
  addIslandTower(tower, tower, { x: 0, z: 0 }).dispose();
  addLighthouse(tower, { x: 0, z: 0 });
  parts.push([new THREE.DodecahedronGeometry(1).scale(2.4, 0.66, 1.2).translate(TOWER_X, -0.82, -15), "#E9D9B7"]);
  return parts;
}

function fishCrates(): Parts {
  const parts: Parts = [];
  for (const [index, x] of crateXs.entries()) {
    parts.push([boxGeo(0.82, 0.55, 0.82, x, 0.275, 0), index === 1 ? "#527d78" : "#aa6b60"]);
    for (const y of [0.08, 0.46]) parts.push([boxGeo(0.88, 0.09, 0.88, x, y, 0), index === 1 ? "#79a39b" : "#ca8b79"]);
    parts.push([boxGeo(0.66, 0.07, 0.035, 0, 0, 0).rotateZ(0.45).translate(x, 0.27, 0.415), "#f1c58a"]);
  }
  return parts;
}

function sandwichHalf(): Parts {
  // Two cut triangles fit together until the last shot.
  const face = new THREE.Shape();
  face.moveTo(-0.22, -0.21); face.lineTo(0.22, -0.21); face.lineTo(-0.22, 0.21); face.closePath();
  return ([[0, 0.084, "#e5a552"], [0.082, 0.040, "#69a956"], [0.121, 0.040, "#d95240"],
    [0.160, 0.082, "#ffd688"]] as const).map(([y, depth, color]) => [
    new THREE.ExtrudeGeometry(face, { depth, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y, 0), color,
  ]);
}

export class HarborFilm {
  private scene = new THREE.Scene();
  private camera = new THREE.OrthographicCamera(-4, 4, 2.25, -2.25, 0.1, 120);
  private shotX = 0.3;
  private shotWidth = 6.6;
  private shotRise = 0;
  private chasePhoneX = 0;
  private shot = 0;
  private phone = isPhoneDevice();
  private rich = richFx();
  private keeper = Character.far(keeperLook, 0.54);
  private material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
  private geometry: THREE.BufferGeometry[] = [];
  private mesh(parts: Parts) {
    const geo = colourMerge(parts);
    this.geometry.push(geo);
    return new THREE.Mesh(geo, this.material);
  }
  private crates = this.mesh(fishCrates());
  private bird = new THREE.Group();
  private flying = new THREE.Group();
  private wings: THREE.Mesh[];
  private perched: THREE.Mesh;
  private lunch = new THREE.Group();
  private half = this.mesh(sandwichHalf());
  private otherHalf = new THREE.Mesh(this.half.geometry, this.material);
  private hand = new THREE.Vector3();
  private receiver = new THREE.Vector3();
  private reachTarget = new THREE.Vector3();
  private jointTarget = new THREE.Vector3();
  private bend = new THREE.Vector3();
  private jointTurn = new THREE.Quaternion();
  private bill = new THREE.Vector3();
  private billOffset = new THREE.Vector3();
  private gaze = new THREE.Vector3();
  private launch = new THREE.Vector3(-0.62, 2.04, 0.31);
  private projected = new THREE.Vector3();
  private clear = new THREE.Color();
  private viewport = new THREE.Vector4();
  private scissor = new THREE.Vector4();
  private wharfPositions: THREE.BufferAttribute;
  private towerPositions: Float32Array;
  private towerOffset = 0;
  private split = 0;

  constructor() {
    const body: Parts = [], folded: Parts = [], wings: [Parts, Parts] = [[], []];
    addGull(body, 0, 0, 0, 0, true, wings);
    addGull(folded, 0, 0, 0, 0, false);
    for (const parts of [body, folded]) for (const side of [-1, 1]) {
      parts.push([new THREE.SphereGeometry(0.033, 6, 4).translate(side * 0.115, 0.3, 0.25), "#293638"]);
    }
    this.wings = wings.map(parts => this.mesh(parts));
    this.flying.add(this.mesh(body), ...this.wings);
    this.perched = this.mesh(folded);
    this.bird.add(this.flying, this.perched);
    this.otherHalf.rotation.y = Math.PI;
    this.lunch.add(this.half, this.otherHalf);
    this.lunch.scale.setScalar(1.16);
    this.keeper.steady = true;
    this.keeper.fidgets = false;
    this.scene.background = new THREE.Color("#6BAAC6");
    this.scene.fog = new THREE.FogExp2("#6BAAC6", 0.024);
    const sun = new THREE.DirectionalLight("#fff3da", 1.5);
    sun.position.set(-4, 8, 5);
    // Keep the tower last in the wharf batch so portrait framing can move it without adding a draw call.
    const tower = lighthouse();
    const towerVertices = tower.reduce((count, [g]) => count + (g.index?.count ?? g.getAttribute("position").count), 0);
    const set = this.mesh([...wharf(), ...tower]);
    this.wharfPositions = (set.geometry.getAttribute("position") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage);
    this.towerPositions = (this.wharfPositions.array as Float32Array).slice(-3 * towerVertices);
    this.scene.add(new THREE.HemisphereLight("#fff7e8", "#a19183", 1.3), sun,
      set, this.crates, this.keeper.root, this.bird, this.lunch);
  }

  pose(t: number, shot: number, dt: number, handoff = AUTOPLAY) {
    const k = this.keeper;
    let kx = -1.0, ky = 0, yaw = 0.62, lean = 0, run = false;
    let bx = 1.6, by = 2.1, bz = 0.04, heading = -1.2, roll = 0, flight = true;
    let cameraX = 0.35, width = 6.6, rise = 0.55;
    let lift = 0, reach = 0, reaction = 0, toss = 0, settle = 1, squash = 0;
    let steering = 0, weight = 0, receiving = 0, wrist = 0, recoil = 0, tossHeight = 0;
    const stolen = t >= BEATS.theft, caught = t >= BEATS.catch;
    this.crates.visible = shot === 3;
    if (shot <= 1) {
      lift = ramp(t, BEATS.title + 0.15, BEATS.title + 1.15);
      const peek = ramp(t, BEATS.spot - 0.65, BEATS.theftShot);
      bx = mix(1.6, 0.62, peek);
      by = watchHeight(t);
      yaw = mix(0.29, 0.62, peek);
    } else if (shot === 2) {
      const dive = ramp(t, BEATS.theftShot + 0.3, BEATS.theft);
      const flee = ramp(t, BEATS.theft, BEATS.emptyHandEnd + 0.25);
      const chase = ramp(t, BEATS.emptyHandEnd, BEATS.crates);
      reaction = ramp(t, BEATS.theft + 0.06, BEATS.emptyHand) * (1 - chase);
      lift = 1;
      bx = mix(0.62, 0.14, dive) + 1.38 * flee + 2.1 * chase;
      by = mix(watchHeight(BEATS.theftShot), 1.26, dive) + 1.04 * flee;
      heading = mix(-1.2, 1.38, ramp(t, BEATS.theft, BEATS.emptyHand + 0.18));
      roll = -0.4 * arc(flee);
      kx += 2.1 * chase;
      run = t > BEATS.emptyHandEnd;
      yaw += 0.65 * chase;
      lean = -0.25 * arc(ramp(t, BEATS.theft, BEATS.emptyHand + 0.02)) - 0.14 * chase;
      const close = ramp(t, BEATS.theftShot, BEATS.theftShot + 0.2);
      cameraX = mix(0.35, -0.28, close) + 0.5 * flee + 2.35 * chase;
      width = mix(6.6, 4.65, close) + 0.9 * flee + 0.7 * chase;
      rise = mix(0.55, 0.75, close) + 0.22 * flee - 0.42 * dive * (1 - flee);
    } else if (shot === 3) {
      const u = clamp((t - BEATS.crates) / (BEATS.turn - BEATS.crates), 0, 1);
      kx = mix(RUN_FROM, RUN_TO, u);
      bx = kx + 1.43; heading = 1.33;
      by = 1.65 + 0.25 * Math.sin(u * Math.PI * 6);
      for (const x of crateXs) {
        const jump = clamp((kx - x + JUMP_WIDTH / 2) / JUMP_WIDTH, 0, 1);
        ky += arc(jump) * 1.05;
        lean -= 0.21 * arc(jump);
      }
      for (const landing of BEATS.hurdleLandings) {
        const impact = ramp(t, landing - 0.04, landing + 0.05) * (1 - ramp(t, landing + 0.05, landing + 0.34));
        squash += 0.16 * impact;
      }
      run = true; yaw = 1.21; width = 13.35; cameraX = 0.65;
      this.chasePhoneX = kx + 0.58;
      rise = 0.08;
    } else if (shot === 4) {
      const out = ramp(t, BEATS.turn, BEATS.skid - 0.55);
      const back = ramp(t, BEATS.skid - 0.55, BEATS.catchShot);
      bx = 0.25 + 3.6 * out - 5.35 * back;
      by = 1.69 + 0.86 * arc(back);
      heading = mix(1.3, -1.3, ramp(t, BEATS.skid - 0.85, BEATS.skid - 0.35));
      const stop = ramp(t, BEATS.skid - 0.15, BEATS.skid + 0.65);
      const skid = ramp(t, BEATS.skid - 0.18, BEATS.skid + 0.15) * (1 - ramp(t, BEATS.skid + 0.15, BEATS.skid + 0.85));
      kx = -1.8 + 4.2 * out + 0.8 * stop - 1.2 * ramp(t, BEATS.skid + 1.2, BEATS.catchShot);
      lean = 0.68 * skid; run = t < BEATS.skid || t > BEATS.skid + 1.2;
      yaw = mix(1.28, -1.28, ramp(t, BEATS.skid + 0.35, BEATS.skid + 1.3));
      cameraX = (bx + kx) / 2; width = 6.9; rise = 0.44;
    } else if (shot === 5) {
      const rush = ramp(t, BEATS.catchShot, BEATS.toss);
      // The returning gull stays outboard of the keeper's face and tosses from his far side.
      receiving = ramp(t, BEATS.toss - 0.4, BEATS.catchReady - 0.16);
      const away = ramp(t, BEATS.toss, BEATS.catch + 1.35);
      bx = mix(-0.92, -0.28, rush) - 1.12 * away;
      by = mix(2.05, 2.02, rush) + 0.10 * away;
      settle = 1 - 0.20 * away;
      bz -= 1.6 * ramp(t, BEATS.toss - 0.9, BEATS.catchReady);
      roll = -0.14 * arc(away);
      heading = -1.2;
      const commit = ramp(t, BEATS.catchReady, BEATS.catch);
      steering = mix(handoff.aim, handoff.side, commit);
      weight = mix(handoff.weight ?? handoff.aim, handoff.side, commit) * receiving;
      kx = mix(2.0, CATCH_X, rush) + 0.18 * weight;
      yaw = mix(-0.85, 0.04, receiving);
      ky = -0.13 * receiving - 0.035 * Math.abs(weight);
      lean = -0.15 * arc(ramp(t, BEATS.toss - 0.3, BEATS.catchReady)) - 0.075 * weight;
      run = t < BEATS.toss - 0.24; lift = 1;
      toss = clamp((t - BEATS.toss) / (BEATS.catch - BEATS.toss), 0, 1);
      tossHeight = t > BEATS.catchReady
        ? HANG_HEIGHT * (1 - ramp(t, BEATS.catchReady + 0.025, BEATS.catch - 0.09))
        : TOSS_HEIGHT * arc(toss) + HANG_LIFT * ramp(t, BEATS.catchReady - 0.5, BEATS.catchReady);
      if (t > BEATS.catchReady) wrist = (handoff.acknowledged === "catch" ? 1 : 0.7)
        * (1 - ramp(t, BEATS.catch, BEATS.catch + 0.34));
      const spring = clamp((t - BEATS.catch) / 0.34, 0, 1);
      recoil = spring > 0 && spring < 1 ? Math.sin(spring * Math.PI * 2) * (1 - spring) : 0;
      const close = ramp(t, BEATS.catchShot, BEATS.catchShot + 0.2);
      cameraX = mix(0.25, 0.35, close); width = mix(6.9, 6.2, close); rise = mix(0.44, 0.23, close);
    } else {
      const land = ramp(t, BEATS.perchShot + 0.45, BEATS.perch);
      const hop = ramp(t, BEATS.perch + 1.7, BEATS.shareShot);
      const offer = ramp(t, BEATS.shareShot + 0.25, BEATS.shareReady);
      kx = -0.85; yaw = mix(0.02, 0.78, hop); lift = 1;
      bx = mix(1.64, kx, land) + 1.3 * hop;
      by = mix(2.24, k.height, land) + (0.48 - k.height) * hop + 0.55 * arc(hop);
      bz = mix(0.04, -0.62, hop);
      heading = mix(-1.22, -0.78, hop); flight = t < BEATS.perch || (hop > 0 && hop < 1);
      roll = 0.17 * arc(land); settle = 1 - ramp(t, BEATS.perch - 0.32, BEATS.perch);
      ky = -0.22 * offer; lean = -0.15 * offer; reach = 0.62 * offer;
      const close = ramp(t, BEATS.shareShot, BEATS.shareShot + 0.2);
      cameraX = mix(0.17, -0.22, close); width = mix(5.65, 3.65, close);
      rise = mix(0.49, -0.36, Math.max(close, hop * 0.82));
    }
    k.setAnim(run ? "run" : "idle");
    k.moveSpeed = run ? 3.2 : 0;
    k.root.position.set(kx, ky, 0.19);
    k.root.scale.set(1 + 0.5 * squash, 1 - squash, 1 + 0.5 * squash);
    k.root.rotation.set(0, yaw, lean, "ZXY");
    k.mood = reaction > 0.5 ? "surprised" : "friendly";
    k.watch = this.rich && shot === 2 && t <= BEATS.emptyHandEnd
      ? this.gaze.set(bx, by, bz).lerp(this.hand, reaction * 0.94)
      : null;
    k.update(t >= BEATS.tableau ? 0 : Math.min(0.12, dt));
    if (shot === 2) {
      k.headJoint.rotation.y += 0.27 * arc(ramp(t, BEATS.theft, BEATS.emptyHand + 0.08));
      k.headJoint.rotation.x += 0.45 * reaction;
    }
    if (shot === 5) {
      k.headJoint.rotation.y += (handoff.side ? handoff.side * 0.25 : 0.12) * receiving;
      k.headJoint.rotation.x -= 0.16 * arc(toss);
    }
    if (shot === 6) k.headJoint.rotation.x -= 0.26 * arc(ramp(t, BEATS.perch - 1, BEATS.perch + 1.25));
    if (shot === 7) k.headJoint.rotation.x += 0.26 * reach + 0.12 * arc(ramp(t, BEATS.split, BEATS.tableau));
    if (!run) {
      const arm = k.joint("armR").rotation, fore = k.joint("foreR").rotation;
      arm.x = mix(-0.18, -0.86 - reach * 0.5, lift);
      fore.x = mix(-0.25, -0.8 + reach * 0.54, lift);
      fore.y += 0.39 * reaction;
      if (shot === 2 && handoff.acknowledged === "take" && t > BEATS.takeReady) {
        const grip = 1 - ramp(t, BEATS.theft, BEATS.emptyHand + 0.08);
        arm.x -= 0.12 * ramp(t, BEATS.takeReady, BEATS.theft) * grip;
        fore.y -= 0.5 * grip;
        fore.z += 0.22 * grip;
      }
    }
    if (shot === 5 && receiving > 0) {
      this.plantFoot("legL", "shinL", CATCH_X - 0.24, 0.18, receiving);
      this.plantFoot("legR", "shinR", CATCH_X + 0.24, 0.24, receiving);
      const fore = k.joint("foreR");
      this.palm(steering, this.reachTarget);
      this.reachTarget.y -= 0.055 * recoil;
      this.solveLimb(k.joint("armR"), fore, k.rightHand.position.length(), this.reachTarget, -1, receiving,
        k.rightHand.position, -0.48 * wrist);
    }
    k.rightHand.getWorldPosition(this.hand);
    this.bird.position.set(bx, by, bz);
    this.bird.rotation.set(flight ? -0.09 : 0, heading, roll + (flight ? Math.sin(t * 9) * 0.11 : 0), "YXZ");
    this.flying.visible = flight; this.perched.visible = !flight;
    const phase = shot === 3 ? (t - BEATS.crates) * 12 : (t - BEATS.spot) * 7 + 1.1;
    const flap = Math.sin(phase) * 0.51 * (this.rich || shot === 5 ? settle : 1);
    this.wings[0].rotation.z = -flap; this.wings[1].rotation.z = flap;
    this.bird.localToWorld(this.bill.set(0, 0.231, 0.475));
    if (shot === 2) {
      const meet = ramp(t, BEATS.takeReady - 0.06, BEATS.theft) * (1 - ramp(t, BEATS.theft, BEATS.theft + 0.4));
      this.alignBill(this.hand, meet);
    } else if (shot === 5) {
      const meet = ramp(t, BEATS.toss - 0.28, BEATS.toss) * (1 - ramp(t, BEATS.toss, BEATS.toss + 0.34));
      this.alignBill(this.launch, meet);
    }
    this.lunch.position.copy(stolen && !caught ? this.bill : this.hand);
    if (shot === 5 && t >= BEATS.toss && !caught) {
      this.palm(handoff.side, this.receiver);
      this.lunch.position.lerpVectors(this.launch, this.receiver, ramp(t, BEATS.toss, BEATS.catchReady));
      this.lunch.position.y += tossHeight;
      // Curl around the face after release, then land squarely in the palm.
      const outside = ramp(t, BEATS.catchReady, BEATS.catchReady + 0.07) * (1 - ramp(t, BEATS.catchReady + 0.2, BEATS.catch));
      this.lunch.position.x += 0.65 * handoff.side * outside;
    }
    this.lunch.rotation.z = 0.13 + 0.52 * Math.sin(toss * Math.PI * 2) - 0.34 * recoil;
    this.split = ramp(t, BEATS.split, BEATS.share);
    this.placeHalf();
    this.shot = shot;
    this.shotX = cameraX;
    this.shotWidth = width;
    this.shotRise = rise;
  }

  private palm(aim: number, target: THREE.Vector3) {
    return target.set(CATCH_X + 0.06 + CATCH_TRAVEL * aim, 0.85, 0.43);
  }

  private plantFoot(leg: "legL" | "legR", shin: "shinL" | "shinR", x: number, z: number, amount: number) {
    const knee = this.keeper.joint(shin);
    this.reachTarget.set(x, 0.052, z);
    this.solveLimb(this.keeper.joint(leg), knee, -knee.position.y, this.reachTarget, 1, amount);
  }

  // Both joints point down at rest. Solve in parent space so the feet can stay on the same boards as the hips move.
  private solveLimb(upper: THREE.Object3D, lower: THREE.Object3D, lowerLength: number,
    end: THREE.Vector3, bendZ: number, amount: number, lowerAxis = DOWN, twist = 0) {
    const upperLength = -lower.position.y;
    const direction = upper.parent!.worldToLocal(this.jointTarget.copy(end)).sub(upper.position);
    const distance = clamp(direction.length(), Math.abs(upperLength - lowerLength) + 0.001, upperLength + lowerLength - 0.001);
    direction.normalize();
    const along = (upperLength ** 2 - lowerLength ** 2 + distance ** 2) / (2 * distance);
    const bend = this.bend.set(0, 0, bendZ).addScaledVector(direction, -bendZ * direction.z).normalize();
    bend.multiplyScalar(Math.sqrt(Math.max(0, upperLength ** 2 - along ** 2))).addScaledVector(direction, along);
    direction.multiplyScalar(distance).sub(bend);
    upper.quaternion.slerp(this.jointTurn.setFromUnitVectors(DOWN, bend.normalize()), amount);
    direction.normalize().applyQuaternion(this.jointTurn.copy(upper.quaternion).invert());
    bend.copy(lowerAxis).normalize();
    lower.quaternion.slerp(this.jointTurn.setFromUnitVectors(bend, direction), amount);
    if (twist) lower.rotateOnAxis(bend, twist * amount);
  }

  private alignBill(target: THREE.Vector3, amount: number) {
    const offset = this.billOffset.subVectors(target, this.bill).multiplyScalar(amount);
    this.bird.position.add(offset);
    this.bill.add(offset);
  }

  private placeHalf() {
    this.otherHalf.position.set(0, 0, 0);
    if (this.split) {
      this.otherHalf.position.copy(this.lunch.worldToLocal(this.projected.copy(this.bill))).multiplyScalar(this.split);
    }
  }

  private frame(rect: FilmRect) {
    const { aspect } = rect;
    const following = this.phone && this.shot === 3;
    const cameraX = following ? this.chasePhoneX : this.shotX;
    const width = following ? (aspect > 1.5 ? 6.2 : 5.3) : this.shotWidth;
    const rise = following ? (aspect > 1.5 ? 0.40 : 0.17) : this.shotRise;
    // The establishing tower frames the bay. During close shots it stays beyond the set edge.
    const towerOffset = this.shot === 2 || this.shot >= 5 ? 6.5 : 0.62;
    if (towerOffset !== this.towerOffset) {
      const { array } = this.wharfPositions;
      const start = array.length - this.towerPositions.length;
      for (let i = 0; i < this.towerPositions.length; i += 3) array[start + i] = this.towerPositions[i] + towerOffset;
      this.wharfPositions.clearUpdateRanges();
      this.wharfPositions.addUpdateRange(start, this.towerPositions.length);
      this.wharfPositions.needsUpdate = true;
      this.towerOffset = towerOffset;
    }
    const scale = this.phone ? Math.max(1.16, 29 * width / (0.43 * rect.width)) : 1.16;
    if (this.lunch.scale.x !== scale) { this.lunch.scale.setScalar(scale); this.placeHalf(); }
    this.camera.left = -width / 2; this.camera.right = width / 2;
    this.camera.top = rise + width / (2 * aspect); this.camera.bottom = rise - width / (2 * aspect);
    this.camera.position.set(cameraX, 1.99, 10);
    this.camera.lookAt(cameraX, 1.35, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  target(rect: FilmRect) {
    const point = this.lunch.localToWorld(this.projected.set(0, 0.12, 0)).project(this.camera);
    return { x: rect.width * (1 + point.x) / 2, y: rect.height * (1 - point.y) / 2,
      travel: rect.width * CATCH_TRAVEL / (this.camera.right - this.camera.left) };
  }

  draw(renderer: THREE.WebGLRenderer, w: number, h: number, rect = filmRect(w, h)) {
    const { aspect, width, height, left: x, bottom: y } = rect;
    this.frame(rect);
    renderer.getClearColor(this.clear);
    const alpha = renderer.getClearAlpha();
    renderer.getViewport(this.viewport);
    renderer.getScissor(this.scissor);
    const scissorTest = renderer.getScissorTest();
    renderer.setClearColor(0x141525, 1);
    renderer.setScissorTest(false);
    renderer.clear();
    renderer.setViewport(x, y, width, height);
    renderer.setScissor(x, y, width, height); renderer.setScissorTest(true);
    try { renderer.render(this.scene, this.camera); }
    finally {
      renderer.setScissor(this.scissor); renderer.setScissorTest(scissorTest);
      renderer.setViewport(this.viewport);
      renderer.setClearColor(this.clear, alpha);
    }
  }

  dispose() {
    this.keeper.dispose();
    this.geometry.forEach(g => g.dispose());
    this.material.dispose();
    this.scene.clear();
  }
}
