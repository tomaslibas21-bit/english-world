// Character factory: the original blocky Character for "blocks", a styled one otherwise.
import * as THREE from "three";
import type { Look } from "../../content/npcs";
import { Character, type Anim, type Moment, type Mood } from "./Character";
import { StyledCharacter } from "./StyledCharacter";
import type { PoolPose } from "./poolPose";
import { HERO_COLORS, markPlayerOutfit } from "./heroOutfit";
import type { NaturalPoseDriver, NaturalRig } from "../talkNatural/contract";
import { STYLED } from "../style";

export type CharacterJoint = "body" | "head" | "armL" | "armR" | "foreL" | "foreR" | "legL" | "legR" | "shinL" | "shinR";

/** What the game needs from a character (the original Character and StyledCharacter both fit). */
export interface GameCharacter {
  root: THREE.Group;
  readonly rightHand: THREE.Group;
  anim: Anim;
  readonly height: number;
  readonly headJoint: THREE.Object3D;
  joint(name: CharacterJoint): THREE.Object3D;
  talkPose?: NaturalPoseDriver;
  naturalRig?(): NaturalRig | undefined;
  beginNaturalPose?(preserveWork?: boolean): void;
  canNoticeTalk?(): boolean;
  setAnim(a: Anim): void;
  setBackpack?(visible: boolean): void;
  update(dt: number): void;
  headPosition?(out: THREE.Vector3): THREE.Vector3;
  /** Talk for `seconds`; `level` tells how loud the voice is right now (0–1; -1: it has ended; null: no recording to
   *  follow), for the mouth. */
  talk(seconds: number, level?: () => number | null, vowel?: () => number | null): void;
  /** (The original Character.) An expression for a while: the conversation gives each line its own (mood.ts moodOf). */
  express?(kind: Mood, seconds?: number): void;
  /** Where the learner is (a point kept up to date by the game): the eyes and the head turn to it when it comes within
   *  `noticeWithin` m, or steadily while `attentive`. */
  watch?: THREE.Vector3 | null;
  noticeWithin?: number;
  /** Their eyes stay on the watched point (someone taking part in the conversation). */
  steady?: boolean;
  /** Leaning back on a lounger while sitting (radians). */
  recline?: number;
  /** The real speed (m/s) and a sideways lean into turns (the original Character; others ignore them). */
  moveSpeed?: number;
  bank?: number;
  /** A hop (movement.ts Hop): the body drawn this high off the ground (m), the legs tucked (0–1), the landing's
   *  squash (the original Character; StyledCharacter only lifts). */
  lift?: number;
  tuck?: number;
  squash?: number;
  /** Somersaults in the air (radians forwards, 0…4π for two; the original Character). */
  flip?: number;
  /** Where the legs are in their swing (radians; a foot comes down at every π/2 + kπ), for the footsteps (the original
   *  Character). */
  readonly stepPhase?: number;
  /** A nod when the learner's answer was understood, a puzzled look when not, applause when the task is done (the
   *  original Character). */
  react?(kind: "nod" | "puzzled" | "clap" | null): void;
  /** The seat top's height for the "sit" pose (the original Character; StyledCharacter assumes 0.5 m). */
  seatY?: number;
  /** The little things people do while they wait (the original Character): `attentive` stops them (the player is
   *  close by, or talking with them), `fidgets` false means none at all (the player), `busy` is what their hands do. */
  attentive?: boolean;
  fidgets?: boolean;
  handSurface?: import("./hands").HandSurface;
  handTargets?: Partial<Record<"L" | "R", import("./hands").HandTarget>>;
  reachHand?(side: "L" | "R", point: THREE.Vector3, weight?: number, grip?: import("./hands").HandGrip, normal?: THREE.Vector3, minElbowY?: number, elbowPole?: THREE.Vector3): void;
  gripHand?(side: "L" | "R", radius: number | false, axis?: import("./hands").HandGripAxis): void;
  handCenter?(side: "L" | "R", out?: THREE.Vector3): THREE.Vector3;
  handGrip?(side: "L" | "R", out?: THREE.Vector3, radius?: number): THREE.Vector3;
  clearHands?(): void;
  busy?: "wipe" | "type" | "cup" | "paper" | "wheel" | "tiller" | "doorL" | "doorR" | null;
  /** The mode is supporting an object with both hands. */
  handsOccupied?: boolean;
  /** At a car's wheel or a boat's tiller: how far it is turned (−1…1; the original Character). */
  steer?: number;
  /** Swimming (0–1) and, under water, diving (0–1): src/game/water.ts SWIM (the original Character). */
  swim?: number;
  poolPose?: PoolPose;
  wading?: boolean;
  dive?: number;
  /** On a surfboard (src/game/surf/; the original Character): lying on it and paddling, standing side-on, astride. */
  surf?: { prone: number; stance: number; crouch: number; pitch: number; stroke: number; wobble: number; straddle: number; step?: { left: THREE.Vector3; right: THREE.Vector3; blend: number } };
  holdMoment?(kind: Moment): void;
  /** Drawn as its far version (the original Character, once one is attached: Character.far, attachFar). */
  setFar?(on: boolean): void;
  /** Frees GPU memory the character doesn't share (Game calls it before removing an NPC). The styled
   *  characters need none: their geometry is cached per look, their materials are shared and the
   *  skeleton frees its bone texture when removed from the scene. */
  dispose?(): void;
}

/** Soft round shadows under everyone's feet, for the quality without sun shadows. */
export function setBlobShadows(on: boolean) { Character.blobShadows = on; }

/** Mark the learner for the cotton harbor cap or its matching beach wristband. */
export function withBackpack(look: Look): Look {
  return markPlayerOutfit(look, HERO_COLORS.pack);
}

/** The player's own colours in surf clothes, with only the accessories that stay on in the water. */
export function surfLook(look: Look): Look {
  const { backpack, carry, phone, ...clothes } = look;
  return markPlayerOutfit({
    ...clothes,
    rash: true,
    sleeves: "short",
    swim: "trunks",
    shorts: false,
    skirt: false,
    flipflops: true,
    shoes: look.skin,
    acc: look.acc?.filter((a) => a === "beard" || a === "mustache" || a === "earrings" || a === "flower"),
  });
}

export function createCharacter(look: Look): GameCharacter {
  return STYLED ? new StyledCharacter(look) : new Character(look);
}

/** Gives `ch` (made by createCharacter from `look`, posed: seated or not) a far version in fewer triangles (graphics
 *  round 5, theme.ts `farPeople`); false where there is none (the styled characters). */
export function addFarVersion(ch: GameCharacter, look: Look): boolean {
  if (!(ch instanceof Character)) return false;
  const twin = Character.far(look);
  if (ch.anim === "sit") { twin.seatY = ch.seatY; twin.setAnim("sit"); }
  return ch.attachFar(twin);
}
