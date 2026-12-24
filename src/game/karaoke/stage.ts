import * as THREE from "three";
import { KARAOKE_SIGN } from "../../content/karaokeCopy";
import { ceibaBackdrop } from "./ceibaBackdrop";
import { THEME } from "../world/theme";
import type { CameraRig } from "../camera";
import type { KaraokeCues } from "./practice";
import type { GameCharacter } from "../characters";
import { Merger, mat, boxGeo, cylGeo, colourMerge, textTexture, type Colliders } from "../world/util";

export const KARAOKE_PLACE = "sunny-cup";
export const KARAOKE_PROMPT = { x: 4.2, z: 2.8 };
const LAMP_GLOW = "#9c571f";

export const KARAOKE_MARK = { x: 5.7, z: 2.6, y: 0.08, rot: -2.35 };
export const KARAOKE_PICKUP_LAMP = { x: 6.88, y: 2.04, z: 3.29 };

export function makeKaraokeMic() {
  const group = new THREE.Group();
  group.name = "karaoke-hand-mic";
  const merger = new Merger();
  // The origin is the middle of the grip, rather than the bottom of the handle.
  merger.add("mic-handle", mat(THEME.karaoke?.panel ?? "#223b52"), cylGeo(0.035, 0.04, 0.22, 0, 0, 0, 8), false);
  merger.add("mic-grille", mat("#c9a45c"), new THREE.SphereGeometry(0.066, 8, 6).scale(1, 1.2, 1).translate(0, 0.15, 0), false);
  merger.build(group);
  group.rotation.x = -0.7;
  return group;
}

const grip = new THREE.Vector3(), mouth = new THREE.Vector3(), direction = new THREE.Vector3();
const handRotation = new THREE.Quaternion(), shaftRotation = new THREE.Quaternion();
const shaftUp = new THREE.Vector3(0, 1, 0);
const restingMicRotation = new THREE.Quaternion();

/** Both rigs' hand sockets are biased forward for cups. Seat the shaft inside the palm and raise it to sing. */
export function poseKaraokeSinger(player: GameCharacter, mic: THREE.Group,
  { hand = 1, lift = 0, breath = 0, listening = 0, bow = 0, accent = 0, lead = 0, pickup = 0, mark = 0, clap = 0 } = {}) {
  const arm = player.joint("armR"), fore = player.joint("foreR");
  // The styled rigs' shoulders sit higher relative to their heads. Use a lower elbow there.
  const highShoulder = THREE.MathUtils.clamp((arm.position.y / player.height - 0.69) / 0.1, 0, 1);
  arm.rotation.set(hand * THREE.MathUtils.lerp(-1.05, -0.45, highShoulder) - lift * 0.13, -0.32 * hand, 0.08);
  fore.rotation.set(THREE.MathUtils.lerp(-0.52, THREE.MathUtils.lerp(-1.85, -1.45, highShoulder), hand), 0, 0);
  const palm = Math.max(lead, clap);
  player.joint("head").rotation.set(0.14 * bow - 0.1 * breath + 0.035 * accent + 0.1 * pickup + 0.13 * mark,
    0.32 * listening, -0.07 * listening);
  player.joint("body").rotation.x = 0.23 * bow - 0.063 * breath + 0.035 * clap + 0.055 * mark;
  player.joint("armL").rotation.set(-0.1 - 0.15 * listening - 0.12 * accent - 0.58 * palm - 0.32 * pickup - 0.34 * mark,
    0.14 * listening - 0.22 * clap, -0.08 - 0.16 * listening - 0.42 * palm - 0.16 * pickup - 0.24 * mark);
  player.joint("foreL").rotation.set(-0.18 - 1.12 * palm - 0.68 * pickup - 0.92 * mark, 0.65 * palm + 0.3 * clap, 0.16 * palm);
  const socket = player.rightHand;
  // The shaft touches the open grip in front of the palm, leaving the wrist visible.
  if (player.handGrip) {
    const width=socket.userData.handWidth ?? socket.position.z/0.032;
    player.gripHand?.("R",0.038);
    mic.position.set(-0.034*width-0.038-socket.position.x,0,-socket.position.z)
      .applyQuaternion(handRotation.copy(socket.quaternion).invert());
  }
  else mic.position.set(-socket.position.x, 0, -socket.position.z * 0.55)
    .applyQuaternion(handRotation.copy(socket.quaternion).invert());
  player.root.updateMatrixWorld(true);
  mic.getWorldPosition(grip);
  mouth.set(0.04, player.height * 0.83, 0.18);
  player.root.localToWorld(mouth);
  direction.subVectors(mouth, grip).normalize();
  // A shaft along the hand's breadth stays beside the palm, with both handle ends exposed.
  if(player.handGrip) direction.set(0,0,1).transformDirection(fore.matrixWorld);
  shaftRotation.setFromUnitVectors(shaftUp, direction);
  socket.getWorldQuaternion(handRotation).invert();
  if(!player.handGrip) shaftRotation.slerp(restingMicRotation,1-hand);
  mic.quaternion.copy(handRotation.multiply(shaftRotation));
}

export function karaokeVoice(cues: KaraokeCues | undefined, seconds: number, rate: number) {
  const { phrase, next } = cues ?? {};
  const until = next ? (next.start - seconds) / rate : Infinity;
  const breath = THREE.MathUtils.smoothstep(0.34 - until, 0, 0.34);
  const since = phrase ? (seconds - phrase.start) / rate : Infinity;
  const lift = Math.max(breath * 0.55, 1 - THREE.MathUtils.smoothstep(since, 0, 0.24));
  const word = phrase?.words.find(([start, end]) => seconds >= start && seconds < end);
  const accent = word ? Math.sin(Math.PI * (seconds - word[0]) / (word[1] - word[0])) : 0;
  return { breath, lift, accent, raised: !!phrase || until <= 0.22 };
}

/** Both clay globes already share one mesh in the booth. */
export function karaokeLamp(room: THREE.Group) {
  const lamp = room.getObjectByName("karaoke-booth")?.getObjectByName("booth-lamps");
  if (!(lamp instanceof THREE.Mesh) || !lamp.material.emissive) return;
  const original = lamp.material;
  const material = lamp.material = original.clone();
  return (strength: number) => {
    if (strength < 0) { lamp.material = original; material.dispose(); }
    else material.emissiveIntensity = original.emissiveIntensity * (1 + 3 * strength);
  };
}

/** The café owns these static meshes for the lifetime of its cached interior. */
export function addKaraokeBooth(room: THREE.Group, colliders: Colliders) {
  const group = new THREE.Group();
  group.name = "karaoke-booth";
  const merger = new Merger();
  const parts: [THREE.BufferGeometry, THREE.ColorRepresentation][] = [];
  const box = (color: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
    parts.push([boxGeo(w, h, d, x, y, z), color]);
  const { panel, trim, floor, stand } = THEME.karaoke ?? {
    panel: "#223b52", trim: "#c9a45c", floor: "#b98050", stand: "#faf5e9",
  };
  box(trim, 2.4, 0.045, 1.8, 5.8, 0.0225, 2.6);
  box(floor, 2.32, 0.035, 1.72, 5.8, 0.0625, 2.6);
  box(panel, 0.09, 2.35, 1.8, 7.03, 1.2, 2.6);
  box(trim, 0.12, 0.045, 1.85, 6.97, 2.38, 2.6);
  // A clear, walk-up lectern at the aisle side of the platform.
  box(panel, 0.48, 0.06, 0.42, 5.02, 0.11, 3.05);
  box(THEME.karaoke ? stand : floor, 0.08, 0.87, 0.08, 5.02, 0.55, 3.05);
  box(stand, 0.58, 0.06, 0.42, 5.02, 1.02, 3.05);
  if (THEME.karaoke) {
    // A clothbound cancionero sits open, tilted toward someone standing in the aisle.
    const page = (color: string, w: number, h: number, d: number, x: number, y: number, z: number) =>
      parts.push([boxGeo(w, h, d, x, y, z).rotateZ(0.28).translate(5.02, 1.12, 3.05), color]);
    page(trim, 0.39, 0.026, 0.38, 0, 0, 0);
    for (const side of [-1, 1]) {
      page(stand, 0.36, 0.018, 0.17, 0, 0.022, side * 0.088);
      for (const x of [-0.055, 0, 0.055]) page(panel, 0.012, 0.003, 0.11, x, 0.033, side * 0.088);
    }
  } else box("#954336", 0.045, 0.009, 0.4, 4.82, 1.055, 3.05);
  // Upright stand and cradle. The docked microphone disappears while the avatar carries it.
  parts.push([cylGeo(0.19, 0.22, 0.035, 5.7, 0.1, 2.5, 12), panel]);
  parts.push([cylGeo(0.018, 0.024, 1.15, 5.7, 0.69, 2.5, 8), panel]);
  parts.push([new THREE.CircleGeometry(0.72, 24).rotateX(-Math.PI / 2).scale(1.3, 1, 1)
    .translate(5.65, KARAOKE_MARK.y + 0.002, 2.58), THEME.karaoke ? "#ce8961" : "#ca935d"]);
  for (const z of [1.91, KARAOKE_PICKUP_LAMP.z]) {
    if (THEME.karaoke) {
      // Clay sconces with a warm glass globe. Both globes share the existing emissive draw.
      parts.push([cylGeo(0.072, 0.12, 0.08, 6.88, 2.12, z), trim]);
      merger.add("booth-lamps", mat("#ffe0a2", { emissive: "#a3672a" }),
        new THREE.SphereGeometry(0.09, 10, 8).scale(1, 1.18, 1).translate(KARAOKE_PICKUP_LAMP.x, KARAOKE_PICKUP_LAMP.y, z), false);
      continue;
    }
    box("#223b52", 0.14, 0.32, 0.24, 6.9, 2.07, z);
    merger.add("booth-lamps", mat("#ffcf7a", { emissive: LAMP_GLOW }), boxGeo(0.02, 0.23, 0.17, 6.81, 2.07, z), false);
  }
  const set = new THREE.Mesh(colourMerge(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
  set.name = "karaoke-static";
  group.add(set);
  merger.build(group);
  const docked = makeKaraokeMic();
  docked.name = "karaoke-docked-mic";
  docked.position.set(5.7, 1.36, 2.5);
  group.add(docked);
  const sign = THEME.karaoke ? ceibaBackdrop(THEME.karaoke) : new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.38), new THREE.MeshBasicMaterial({
    map: textTexture(KARAOKE_SIGN, { bg: panel, fg: stand, w: 512, h: 144 }),
  }));
  sign.name = "karaoke-sign";
  if (THEME.karaoke) {
    sign.position.set(6.98, 1.2, 2.6);
    sign.rotation.y = -Math.PI / 2;
  } else sign.position.set(5.8, 2.06, 1.74);
  group.add(sign);
  room.add(group);
  colliders.addBox(5.8, 2.6, 2.4, 1.8);
  colliders.addBox(5.02, 3.05, 0.58, 0.42);
  return group;
}

type StageShot = NonNullable<CameraRig["stage"]>;
/** Another way to look at the stage, where the room is another (real/games/marks.ts). */
export const KARAOKE_VIEW: { preview?: () => StageShot; aim?: (shot: StageShot, aspect: number, finish: boolean, readerBeside: boolean) => void } = {};

export function karaokePreviewShot(): StageShot {
  if (KARAOKE_VIEW.preview) return KARAOKE_VIEW.preview();
  return { pos: new THREE.Vector3(2.9, 1.86, 4.72), look: new THREE.Vector3(5.82, 1.12, 2.6), fov: 54, rate: 18 };
}

export function karaokeShot(aspect: number, audience = false, readerBeside = false): StageShot {
  const shot = { pos: new THREE.Vector3(), look: new THREE.Vector3(), fov: 43, rate: 18 };
  aimKaraokeShot(shot, aspect, audience, undefined, readerBeside);
  return shot;
}

export function aimKaraokeShot(shot: StageShot, aspect: number, audience: boolean, finish?: GameCharacter, readerBeside = false) {
  if (KARAOKE_VIEW.aim) { KARAOKE_VIEW.aim(shot, aspect, !!finish, readerBeside); return; }
  const portrait = aspect < 0.9;
  if (readerBeside) {
    shot.pos.set(2.14, 1.57, 3.04);
    shot.look.set(KARAOKE_MARK.x, 0.89, KARAOKE_MARK.z);
    shot.fov = 43;
  } else if (finish) {
    shot.pos.set(0.15, 1.72, 3.48);
    shot.look.set((KARAOKE_MARK.x + finish.root.position.x) / 2, 0.95, (KARAOKE_MARK.z + finish.root.position.z) / 2);
    shot.fov = 48;
  } else if (audience && aspect >= 1.15) {
    shot.pos.set(0.05, 1.63, 2.9);
    shot.look.set(5.15, 0.91, 1.3);
    shot.fov = 46;
  } else {
    shot.pos.set(portrait ? 0.65 : 1.5, 1.5, portrait ? 2.3 : 3);
    shot.look.set(KARAOKE_MARK.x, 0.6, KARAOKE_MARK.z);
    shot.fov = portrait ? 48 : 43;
  }
}

/** Only privately owned hand-prop geometries are disposed. The material cache stays shared. */
export function disposeKaraokeMic(mic: THREE.Group) {
  mic.removeFromParent();
  mic.traverse((part) => { if (part instanceof THREE.Mesh) part.geometry.dispose(); });
}
