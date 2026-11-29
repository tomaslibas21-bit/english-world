import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COCONUT_GREEN, coconutShell } from "./world/coconutShape";
import type { TalkReferent } from "./world/talkNatural";
import type { TownTheme } from "./world/theme";
import type { GameCharacter } from "./characters";
import type { TalkLayout } from "./talkLayout";
import type { CameraRig } from "./camera";
import type { bindConversationPose } from "./talkNatural/pose";

type Cart = NonNullable<NonNullable<TownTheme["beach"]>["cocos"]>;
export type CocosPhase = "machete" | "show" | "chops" | "straw_show" | "named";
export type CoconutOrder = { straw: boolean; large: boolean };

function atCart([x, z, yaw]: Cart, dx: number, y: number, dz = 0.2) {
  return new THREE.Vector3(dx, y, dz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(new THREE.Vector3(x, 0, z));
}

export function cocosReferent(cart: Cart): TalkReferent {
  return {
    // The prop controller times the public referent itself, including the offer's gaze back to the learner.
    lines: [], kind: "point", prop: "coconut",
    point: atCart(cart, 0.60, 1.38, -0.10),
    frame: [atCart(cart, 0.05, 1.12, -0.70), atCart(cart, 1.05, 2.14, 0.18)],
  };
}

const START_Y = 1.38;
const TOP = Math.PI / 4;

function progress(t: number, from: number, to: number) {
  return THREE.MathUtils.smoothstep(t, from, to);
}

/** Disposable tabletop props. The group enters the scene only during the captioned show. */
export class CocosShow {
  readonly root = new THREE.Group();
  private readonly fruit = new THREE.Group();
  private readonly blade = new THREE.Group();
  private readonly shell: THREE.Mesh;
  private readonly cut: THREE.Mesh;
  private readonly top: THREE.Mesh;
  private readonly straw: THREE.Mesh;
  private readonly materials: THREE.Material[];
  phase: CocosPhase = "machete";
  elapsed = 0;
  private speechSeconds = 2.4;
  private wantsStraw = false;
  private seller?: GameCharacter;
  private learner?: GameCharacter;
  private readonly grip = new THREE.Vector3();
  private readonly cuttingDirection = new THREE.Vector3();
  private readonly turn = new THREE.Quaternion();
  private frameBox?: TalkLayout["picture"];
  private frameSize = "";
  private frameKey = "";
  private gestureKey = "";
  private gesturePose?: GameCharacter["talkPose"];
  private gestureSeconds = 0;
  private readonly lidFace = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0),
    // Tilt the pale underside enough to retain a green edge, rather than a flat token.
    new THREE.Vector3(1.25, 0.75, 0.55).normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), -0.30));
  private readonly inverseFruit = new THREE.Quaternion();

  constructor(private readonly cart: Cart) {
    const green = new THREE.MeshStandardMaterial({ color: COCONUT_GREEN, roughness: 0.85 });
    green.color.lerp(new THREE.Color("#b9d97a"), 0.25);
    const flesh = new THREE.MeshStandardMaterial({ color: "#fff2c9", roughness: 0.85 });
    const pink = new THREE.MeshStandardMaterial({ color: "#e4007c", roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: "#bfcbd4", metalness: 0.25, roughness: 0.45 });
    const wood = new THREE.MeshStandardMaterial({ color: "#593a2a", roughness: 0.9 });
    this.materials = [green, flesh, pink, metal, wood];
    this.shell = new THREE.Mesh(coconutShell(TOP, Math.PI - TOP), green);
    const cap = coconutShell(0, TOP);
    const underside = new THREE.CircleGeometry(Math.sin(TOP) * 0.15, 6).rotateX(Math.PI / 2)
      .translate(0, Math.cos(TOP) * 0.162, 0);
    this.top = new THREE.Mesh(mergeGeometries([cap, underside], true)!, [green, flesh]);
    cap.dispose(); underside.dispose();
    this.cut = new THREE.Mesh(new THREE.CircleGeometry(Math.sin(TOP) * 0.15, 6).rotateX(-Math.PI / 2)
      .translate(0, Math.cos(TOP) * 0.162, 0), flesh);
    this.straw = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.23, 5), pink);
    this.straw.rotation.z = -0.20;
    this.fruit.add(this.shell, this.cut, this.top, this.straw);

    const bladeParts = [
      new THREE.BoxGeometry(0.42, 0.09, 0.025).translate(-0.28, 0.025, 0),
      new THREE.BoxGeometry(0.12, 0.07, 0.024).translate(-0.50, 0.04, 0),
    ];
    const bladeMesh = new THREE.Mesh(mergeGeometries(bladeParts)!, metal);
    bladeParts.forEach(part => part.dispose());
    this.blade.add(bladeMesh, new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.052, 0.05), wood));
    this.root.name = "cocos-show";
    // Work on the customer-facing edge, separate from the stock behind it.
    this.root.position.copy(atCart(cart, 0.52, 0, -0.10));
    this.root.rotation.y = cart[2];
    this.root.add(this.fruit, this.blade);
  }

  cue(scene: THREE.Scene, phase: CocosPhase, order: CoconutOrder, seller?: GameCharacter, learner?: GameCharacter) {
    this.seller = seller;
    this.learner = learner;
    this.phase = phase;
    this.elapsed = 0;
    this.gestureSeconds = 0;
    this.wantsStraw = order.straw;
    this.fruit.scale.setScalar(order.large ? 1.18 : 1);
    this.pose(0);
    scene.add(this.root);
  }

  speechDuration(seconds: number) {
    this.speechSeconds = Math.max(0.9, seconds);
  }

  /** Public referent API holds the existing work gesture. No hand joints or poses are written here. */
  prepare(dt = 0) {
    if (!this.root.parent || !this.seller?.talkPose) return;
    const pose = this.seller.talkPose as GameCharacter["talkPose"] & Partial<Pick<NonNullable<ReturnType<typeof bindConversationPose>>, "referTo">>;
    if (!pose?.referTo) return;
    this.gestureSeconds = Math.max(this.elapsed, this.gestureSeconds + dt);
    const key = `cocos:${this.phase}:${Math.floor(this.gestureSeconds / 0.30)}`;
    if (key === this.gestureKey && pose === this.gesturePose) return;
    this.gestureKey = key; this.gesturePose = pose;
    const point = this.phase === "named" && this.learner
      ? (this.learner.headPosition?.(new THREE.Vector3()) ?? this.learner.root.position.clone().add(new THREE.Vector3(0, 1.5, 0)))
      : atCart(this.cart, 0.60, 1.38, -0.10);
    // Aim at the learner's near cheek so the nearest-arm API keeps the same working hand.
    if (this.phase === "named" && this.learner) point.add(new THREE.Vector3(0.18, 0, 0).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.cart[2]));
    // Reaffirm the settled part of the existing gesture, without restarting its rise on each refresh.
    pose.referTo(key, { ...cocosReferent(this.cart), point, prop: this.phase === "named" ? "learner" : "coconut" }, -0.16);
  }

  /** The native playback clock keeps the three strikes on the spoken count, including slow playback. */
  tick(dt: number, playbackSeconds?: number, loading = false) {
    if (!this.root.parent || loading) return;
    this.elapsed = playbackSeconds === undefined ? this.elapsed + dt : Math.max(this.elapsed, playbackSeconds);
    this.pose(this.elapsed);
  }

  /** Fixed show axis and full motion envelope, fitted to the actual unobscured talk area.
   * The window can only tighten during a show: shorter captions never make the camera pump. */
  frame(layout: TalkLayout, rig: CameraRig) {
    if (!this.root.parent) return false;
    const size = `${layout.width}/${layout.height}`;
    let box = { ...layout.picture };
    const area = (r: typeof box) => Math.max(0, r.x1 - r.x0) * Math.max(0, r.y1 - r.y0);
    for (const obstacle of layout.obstacles) {
      if (obstacle.x1 <= box.x0 || obstacle.x0 >= box.x1 || obstacle.y1 <= box.y0 || obstacle.y0 >= box.y1) continue;
      const choices = [
        { ...box, x1: Math.max(box.x0, obstacle.x0) }, { ...box, x0: Math.min(box.x1, obstacle.x1) },
        { ...box, y1: Math.max(box.y0, obstacle.y0) }, { ...box, y0: Math.min(box.y1, obstacle.y1) },
      ];
      box = choices.reduce((best, next) => area(next) > area(best) ? next : best);
    }
    if (box.x1 - box.x0 < 8 || box.y1 - box.y0 < 8) return false;
    if (!this.frameBox || this.frameSize !== size) this.frameBox = { ...box };
    else {
      const intersection = { x0: Math.max(this.frameBox.x0, box.x0), x1: Math.min(this.frameBox.x1, box.x1),
        y0: Math.max(this.frameBox.y0, box.y0), y1: Math.min(this.frameBox.y1, box.y1) };
      this.frameBox = intersection.x1 > intersection.x0 && intersection.y1 > intersection.y0 ? intersection : { ...box };
    }
    this.frameSize = size;
    const window = this.frameBox;
    // After the catch, spend the narrow phone strip on the hand, block and separated lid.
    // Phase changes may reframe; wrapping captions still share one settled motion envelope.
    const closeWork = layout.width < 600 && (this.phase === "chops" || this.phase === "straw_show");
    const key = `${size}/${window.x0}/${window.x1}/${window.y0}/${window.y1}/${closeWork}`;
    if (key === this.frameKey) return true;
    this.frameKey = key;
    const look = closeWork ? atCart(this.cart, 0.58, 1.47, -0.32) : atCart(this.cart, 0.55, 1.48, -0.40);
    const axis = new THREE.Vector3(1.25, 1.15, 0.55).normalize().applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.cart[2]);
    const lens = new THREE.PerspectiveCamera(50, layout.width / layout.height, 0.05, rig.cam.far);
    // Stay on the boardwalk in front of the cart. A tiny phone window must widen the
    // lens, rather than move the camera through distant buildings to shrink the show.
    lens.position.copy(look).addScaledVector(axis, 4.2);
    lens.lookAt(look); lens.updateMatrixWorld();
    const dx = layout.width / 2 - (window.x0 + window.x1) / 2;
    const dy = layout.height / 2 - (window.y0 + window.y1) / 2;
    lens.setViewOffset(layout.width, layout.height, dx, dy, layout.width, layout.height);
    // Face, grip, block, lid and toss: no empty cart front, stock pile or sky in the fitted envelope.
    const points = closeWork
      ? [atCart(this.cart, 0.30, 1.16, -0.28), atCart(this.cart, 0.84, 1.16, 0.06),
        atCart(this.cart, 0.34, 1.96, -0.18), atCart(this.cart, 0.92, 1.85, -0.68)]
      : [atCart(this.cart, 0.30, 1.10, -0.60), atCart(this.cart, 0.78, 1.10, -0.18),
        atCart(this.cart, 0.68, 2.13, -1.12), atCart(this.cart, 1.04, 2.13, -0.72),
        atCart(this.cart, 1.02, 1.85, 0.02), atCart(this.cart, 0.25, 1.18, 0.30)];
    const head = this.seller?.headPosition?.(new THREE.Vector3()) ?? atCart(this.cart, 0.10, 1.57, -0.92);
    if (!closeWork) for (const x of [-0.22, 0.22]) for (const y of [-0.20, 0.25]) points.push(head.clone().add(new THREE.Vector3(x, y, 0)));
    let near = 28, far = 168;
    for (let i = 0; i < 16; i++) {
      const fov = (near + far) / 2;
      lens.fov = fov; lens.updateProjectionMatrix();
      const fits = points.every(point => {
        const p = point.clone().project(lens), x = (p.x + 1) * layout.width / 2, y = (1 - p.y) * layout.height / 2;
        return p.z < 1 && x >= window.x0 + 2 && x <= window.x1 - 2 && y >= window.y0 + 2 && y <= window.y1 - 2;
      });
      if (fits) far = fov; else near = fov;
    }
    rig.talk = { pos: lens.position.clone(), look };
    rig.presentTalk(layout.width, layout.height, dx, dy, far, 0.05);
    return true;
  }

  private pose(t: number) {
    this.fruit.position.set(0, START_Y, 0);
    this.fruit.rotation.set(0, 0, 0);
    this.blade.position.set(0.45, 1.66, 0);
    this.blade.rotation.set(0, -0.12, -1.15);
    this.blade.visible = this.phase === "machete" || this.phase === "chops";
    this.top.position.set(0, 0, 0);
    this.top.rotation.z = 0;
    const open = this.phase === "straw_show" || this.phase === "named";
    this.cut.visible = open;
    this.top.visible = !open;
    this.straw.visible = this.wantsStraw && open;
    this.straw.position.set(0.02, 0.21, 0);

    if (this.phase === "machete") {
      const flourish = progress(t, 0.15, 1.55);
      this.blade.position.y += 0.17 * Math.sin(Math.PI * flourish);
      this.blade.rotation.z += Math.PI * 2 * flourish;
    }
    if (this.phase === "show") {
      const turn = progress(t, 0.15, 1.65);
      const toss = Math.sin(Math.PI * turn);
      // Toss into the open paving silhouette on the working side, clear of the stock.
      this.fruit.position.set(0.32 * toss, START_Y + 0.56 * toss, -0.82 * toss);
      this.fruit.rotation.set(0.16 * toss, turn * Math.PI * 2, -0.24 * toss);
    }
    if (this.phase === "chops") {
      // The pause after "dos" leaves the third strike near the end of the recorded count.
      const hits = [0.13, 0.40, 0.86].map(fraction => fraction * this.speechSeconds);
      const strike = Math.max(...hits.map(at => Math.max(0, 1 - Math.abs(t - at) / 0.13)));
      this.blade.rotation.z += 1.68 * strike;
      this.blade.position.y -= 0.15 * strike;
      this.fruit.rotation.z = -0.035 * strike;
      const lid = progress(t, hits[2], hits[2] + 0.7);
      this.cut.visible = t >= hits[2];
      this.placeLid(lid);
      this.top.visible = true;
      this.blade.visible = t < hits[2] + 0.25;
    }
    if (this.phase === "straw_show") {
      this.straw.position.y += 0.28 * (1 - progress(t, 0.15, 0.7));
      this.top.visible = true;
      this.placeLid(1);
    }
    if (this.phase === "named") {
      // Preserve a lid beat even when the customer declined the straw phase.
      this.top.visible = t < 1.1;
      const handover = progress(t, 0.3, 1.6);
      if (this.seller) {
        this.seller.rightHand.updateWorldMatrix(true, false);
        this.seller.rightHand.getWorldPosition(this.grip);
        this.root.worldToLocal(this.grip);
        this.fruit.position.copy(this.grip).add(new THREE.Vector3(0.06, 0.08, 0.06 + 0.06 * handover));
      } else this.fruit.position.z += 0.23 * handover;
      this.placeLid(1);
    }
    // The public attachment follows the animated hand, without owning its pose.
    if (this.seller) {
      this.seller.rightHand.updateWorldMatrix(true, false);
      this.seller.rightHand.getWorldPosition(this.grip);
      this.root.worldToLocal(this.grip);
      this.blade.position.copy(this.grip);
      this.cuttingDirection.subVectors(this.fruit.position, this.grip).normalize();
      const swing = this.phase === "chops" ? this.blade.rotation.z - 0.53
        : Math.PI * 2 * progress(t, 0.15, 1.55);
      this.blade.quaternion.setFromUnitVectors(new THREE.Vector3(-1, 0, 0), this.cuttingDirection)
        .multiply(this.turn.setFromAxisAngle(new THREE.Vector3(0, 0, 1), swing));
    }
  }

  private placeLid(amount: number) {
    this.inverseFruit.copy(this.fruit.quaternion).invert();
    this.top.position.set(0.14 * amount, START_Y + 0.27 * amount + 0.15 * Math.sin(Math.PI * amount), -0.48 * amount)
      .sub(this.fruit.position).applyQuaternion(this.inverseFruit);
    this.top.quaternion.identity().slerp(this.lidFace, amount).premultiply(this.inverseFruit);
  }

  stop() { this.root.removeFromParent(); this.frameBox = undefined; this.frameKey = ""; this.gestureKey = ""; this.gesturePose = undefined; }

  dispose() {
    this.stop();
    this.root.traverse(obj => { if (obj instanceof THREE.Mesh) obj.geometry.dispose(); });
    this.materials.forEach(material => material.dispose());
  }
}
