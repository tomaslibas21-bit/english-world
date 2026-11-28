import * as THREE from "three";
import { KEEPER_NPC, NPCS } from "../../content/npcs";
import { Character } from "../characters/Character";
import { addGull } from "../world/gull";
import { addIslandTower, addLighthouse } from "../world/lighthouseTower";
import { isPhoneDevice, richFx } from "../quality";
import { BEATS, filmRect, type FilmRect } from "./program";
import { boxGeo, colourMerge } from "../world/util";

type Parts = [THREE.BufferGeometry, THREE.ColorRepresentation][];
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const ramp = (t: number, from: number, to: number) => THREE.MathUtils.smoothstep(t, from, to);
const arc = (u: number) => 4 * u * (1 - u);
const TOWER_X = 2.4;
const RUN_FROM = -4.5, RUN_TO = 5, JUMP_WIDTH = 1.65;
const crateXs = BEATS.hurdleLandings.map(t =>
  mix(RUN_FROM, RUN_TO, (t - BEATS.crates) / (BEATS.turn - BEATS.crates)) - JUMP_WIDTH / 2);
const watchHeight = (t: number) => 2.12 + 0.08 * Math.cos(t * 2.1);

function wharf(): Parts {
  const parts: Parts = [];
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, color: string) =>
    parts.push([boxGeo(w, h, d, x, y, z), color]);
  box(180, 0.1, 100, 0, -0.84, -22, "#55a9ae");
  for (let i = -24; i <= 24; i++) {
    box(0.58, 0.19, 2.8, i * 0.6, -0.095, 0, i % 3 ? "#cf9764" : "#b98259");
    if (i % 4 === 0) box(0.18, 1.4, 0.22, i * 0.6, -0.65, 1.18, "#6c5347");
  }
  for (let i = 0; i < 44; i++) {
    box(0.35 + i % 5 * 0.24, 0.01, 0.085, (i * 11 % 41) - 20, -0.775, -2 - i * 7 % 13, "#bcdfce");
  }
  for (let i = -10; i <= 10; i++) {
    // Distant islands and spruces break the horizon into overlapping silhouettes.
    const x = i * 3.7;
    parts.push([new THREE.IcosahedronGeometry(1).scale(3.9, 0.7 + Math.cos(i) * 0.3, 1.9)
      .translate(x, -0.72, -27), "#799591"]);
    for (const j of [-1, 0, 1]) parts.push([new THREE.ConeGeometry(0.45, 1.35 + 0.4 * Math.cos(i + j), 5)
      .translate(x + j * 0.63, 0.26, -27), "#4e7970"]);
  }
  for (let i = -3; i <= 3; i++) {
    const x = i ? i * 3.5 : 0.45, z = i ? -1.23 : -0.62;
    box(0.16, 0.58, 0.18, x, 0.18, z, "#895e44");
    box(0.19, 0.09, 0.21, x, 0.43, z, "#ecd8b2");
  }
  const tower = (g: THREE.BufferGeometry, color: string) => parts.push([g.scale(0.19, 0.19, 0.19).translate(TOWER_X, -0.82, -15), color]);
  addIslandTower(tower, tower, { x: 0, z: 0 }).dispose();
  addLighthouse(tower, { x: 0, z: 0 });
  parts.push([new THREE.DodecahedronGeometry(1).scale(2.4, 0.66, 1.2).translate(TOWER_X, -0.82, -15), "#718974"]);
  for (const [x, z] of [[-2.7, -10], [8.1, -8]]) {
    parts.push([new THREE.SphereGeometry(1, 8, 4).scale(1.42, 0.34, 0.53).translate(x, -0.65, z), "#b74b3d"]);
    box(0.055, 2.3, 0.055, x, 0.54, z, "#8a6951");
    const sail = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([
      x + 0.10, -0.27, z, x + 1.07, -0.27, z, x + 0.10, 1.61, z,
    ], 3));
    parts.push([sail, "#fff0c1"]);
  }
  return parts;
}

function fishCrates(): Parts {
  const parts: Parts = [];
  for (const x of crateXs) {
    parts.push([boxGeo(0.82, 0.55, 0.82, x, 0.275, 0), "#a85839"]);
    for (const y of [0.08, 0.46]) parts.push([boxGeo(0.88, 0.09, 0.88, x, y, 0), "#d39863"]);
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
  private keeper = Character.far(NPCS[KEEPER_NPC].look, 0.54);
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
  private bill = new THREE.Vector3();
  private billOffset = new THREE.Vector3();
  private gaze = new THREE.Vector3();
  private launch = new THREE.Vector3(-0.1, 1.95, 0.31);
  private projected = new THREE.Vector3();
  private clear = new THREE.Color();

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
    this.lunch.scale.setScalar(1.12);
    this.keeper.steady = true;
    this.keeper.fidgets = false;
    this.scene.background = new THREE.Color("#ffdfb3");
    this.scene.fog = new THREE.FogExp2("#f4d6a3", 0.024);
    const sun = new THREE.DirectionalLight("#fff3da", 1.5);
    sun.position.set(-4, 8, 5);
    this.scene.add(new THREE.HemisphereLight("#fff7e8", "#a19183", 1.3), sun,
      this.mesh(wharf()), this.crates, this.keeper.root, this.bird, this.lunch);
  }

  pose(t: number, shot: number, dt: number) {
    const k = this.keeper;
    let kx = -1.0, ky = 0, yaw = 0.62, lean = 0, run = false;
    let bx = 1.6, by = 2.1, bz = 0.04, heading = -1.2, roll = 0, flight = true;
    let cameraX = 0.35, width = 6.6, rise = 0.55;
    let lift = 0, reach = 0, reaction = 0, toss = 0, settle = 1, squash = 0;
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
      cameraX = mix(0.35, -0.28, close) + 2.2 * chase;
      width = mix(6.6, 4.45, close) + 1.5 * chase;
      rise = mix(0.55, 0.13, close);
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
      cameraX = (bx + kx) / 2; width = 6.9; rise = 0.06;
    } else if (shot === 5) {
      const rush = ramp(t, BEATS.catchShot, BEATS.toss);
      const dive = ramp(t, BEATS.toss, BEATS.catch);
      const recover = ramp(t, BEATS.catch + 0.12, BEATS.catch + 0.7);
      const away = ramp(t, BEATS.toss, BEATS.catch + 0.7);
      bx = mix(1.7, 0.25, rush) - 1.52 * away;
      by = mix(2.12, 1.74, rush) + 0.44 * away;
      heading = -1.2;
      kx = mix(2.0, 0.96, rush) - 0.34 * dive;
      yaw = -0.85; reach = dive * (1 - recover);
      lean = 0.48 * reach; ky = 0.26 * arc(dive);
      run = t < BEATS.toss; lift = 1; toss = dive;
      const close = ramp(t, BEATS.catchShot, BEATS.catchShot + 0.2);
      cameraX = mix(0.25, 0.32, close); width = mix(6.9, 4.35, close); rise = mix(0.06, 0.25, close);
    } else {
      const land = ramp(t, BEATS.perchShot + 0.45, BEATS.perch);
      const hop = ramp(t, BEATS.perch + 1.7, BEATS.shareShot);
      const offer = ramp(t, BEATS.shareShot + 0.25, BEATS.shareReady);
      kx = -0.85; yaw = mix(0.02, 0.78, hop); lift = 1;
      bx = mix(1.64, kx, land) + 1.3 * hop;
      by = mix(2.52, k.height, land) + (0.48 - k.height) * hop + 0.55 * arc(hop);
      bz = mix(0.04, -0.62, hop);
      heading = mix(-1.22, -0.78, hop); flight = t < BEATS.perch || (hop > 0 && hop < 1);
      roll = 0.17 * arc(land); settle = 1 - ramp(t, BEATS.perch - 0.32, BEATS.perch);
      ky = -0.22 * offer; lean = -0.15 * offer; reach = 0.62 * offer;
      const close = ramp(t, BEATS.shareShot, BEATS.shareShot + 0.2);
      cameraX = mix(0.17, -0.22, close); width = mix(4.85, 3.65, close); rise = mix(0.24, -0.36, close);
    }
    // Against the striped tower, keep the crossing on the red band.
    if (shot === 3 || shot === 4) by = mix(by, 2.32, 1 - ramp(Math.abs(bx - TOWER_X), 0.64, 1.32));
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
    if (shot === 6) k.headJoint.rotation.x -= 0.26 * arc(ramp(t, BEATS.perch - 1, BEATS.perch + 1.25));
    if (shot === 7) k.headJoint.rotation.x += 0.26 * reach + 0.12 * arc(ramp(t, BEATS.split, BEATS.tableau));
    if (!run) {
      k.joint("armR").rotation.x = mix(-0.18, -0.86 - reach * 0.5, lift);
      k.joint("foreR").rotation.x = mix(-0.25, -0.8 + reach * 0.54, lift);
      k.joint("foreR").rotation.y += 0.39 * reaction;
    }
    k.rightHand.getWorldPosition(this.hand);
    this.bird.position.set(bx, by, bz);
    this.bird.rotation.set(flight ? -0.09 : 0, heading, roll + (flight ? Math.sin(t * 9) * 0.11 : 0), "YXZ");
    this.flying.visible = flight; this.perched.visible = !flight;
    const phase = shot === 3 ? (t - BEATS.crates) * 12 : (t - BEATS.spot) * 7 + 1.1;
    const flap = Math.sin(phase) * 0.51 * (this.rich ? settle : 1);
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
      this.lunch.position.lerpVectors(this.launch, this.hand, toss);
      this.lunch.position.y += 0.92 * arc(toss);
    }
    this.lunch.rotation.z = 0.13 + toss * Math.PI * 2;
    const split = ramp(t, BEATS.split, BEATS.share);
    if (split > 0) {
      this.otherHalf.position.copy(this.lunch.worldToLocal(this.projected.copy(this.bill))).multiplyScalar(split);
    } else {
      this.otherHalf.position.set(0, 0, 0);
    }
    this.shot = shot;
    this.shotX = cameraX;
    this.shotWidth = width;
    this.shotRise = rise;
  }

  private alignBill(target: THREE.Vector3, amount: number) {
    const offset = this.billOffset.subVectors(target, this.bill).multiplyScalar(amount);
    this.bird.position.add(offset);
    this.bill.add(offset);
  }

  private frame(aspect: number) {
    const following = this.phone && this.shot === 3;
    const cameraX = following ? this.chasePhoneX : this.shotX;
    const width = following ? 5.3 : this.shotWidth;
    const rise = this.shotRise;
    this.camera.left = -width / 2; this.camera.right = width / 2;
    this.camera.top = rise + width / (2 * aspect); this.camera.bottom = rise - width / (2 * aspect);
    this.camera.position.set(cameraX, 1.99, 10);
    this.camera.lookAt(cameraX, 1.35, 0);
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();
  }

  target(rect: FilmRect) {
    const point = this.lunch.localToWorld(this.projected.set(0, 0.12, 0)).project(this.camera);
    return { x: rect.width * (1 + point.x) / 2, y: rect.height * (1 - point.y) / 2 };
  }

  draw(renderer: THREE.WebGLRenderer, w: number, h: number, rect = filmRect(w, h)) {
    const { aspect, width, height, left: x, bottom: y } = rect;
    this.frame(aspect);
    renderer.getClearColor(this.clear);
    const alpha = renderer.getClearAlpha();
    renderer.setClearColor(0x141525, 1);
    renderer.clear();
    renderer.setViewport(x, y, width, height);
    renderer.setScissor(x, y, width, height); renderer.setScissorTest(true);
    try { renderer.render(this.scene, this.camera); }
    finally {
      renderer.setScissorTest(false); renderer.setViewport(0, 0, w, h);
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
