import { Vector3 } from "three";
import { CENOTE_TOUR_ACCEPT } from "../../content/cenote-tour-lines";
import { getSituation } from "../../content/situations/catalog";
import { countPlay } from "../../state/playStats";
import { audio } from "../audio";
import { reducedMotion, richFx } from "../quality";
import type { GameCharacter } from "../characters";
import { ModeDialogue } from "../kit/dialogue";
import { FrameFade } from "../kit/frameFade";
import type { ModeFrame, ModeInput } from "../kit/modes";
import { keepPhrases } from "../kit/phrases";
import { floorY, waterY } from "../water";
import { CENOTE_ROUTE } from "../world/cenoteTour";
import { CenoteAnimals } from "./animals";
import { CENOTE_MODE, type CenoteTourHost, type WildlifePlan } from "./entry";
import { aimSwim, approachFocus, GAZE_LIMIT, viewHalfWidth, CUT_SWAP, CUT_TO_BAY, CUT_TO_HUT, swimAt } from "./route";
import { resetCenoteTour, useCenoteTour } from "./store";

export const FIRST_DECK_LINE = 2.3;
const cues = [CUT_TO_BAY, 22, 24, 32, 42, 49, 52, 62, CUT_TO_HUT, 76] as const;
export const SNORKEL_FOV = { portrait: 106, wide: 55 };
const DECK_QUIET = 0.9;
const WIDE_DECK_LOOK_Y = 1.45;
const PORTRAIT_DECK_LOOK_Y = 0.85;
const PORTRAIT_DECK_FOV = 94;
const ease = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const acknowledgments: Record<string, string> = {
  see_yes: "ct_together", see_where: "ct_ahead", see_one: "ct_second", see_two: "ct_pair",
};

export class CenoteTourMode {
  active = false;
  elapsed = 0;
  surface: number | null = null;
  private state: "deck" | "transit" | "swim" | "turn" | "returning" = "deck";
  private stopIndex = -1;
  private nextCue = 0;
  private wildlifeTime = 0;
  private freshQuiet = Infinity;
  private departureReady = false;
  private gaze = 0;
  private gazeTarget = 0;
  private secondAt = Infinity;
  private countHoldUntil = 0;
  private previousWet = false;
  private crossed = false;
  private washLeft = 0;
  private focus = 0;
  private inBay = false;
  private home = false;
  private waiting = false;
  private paused = false;
  private fauna?: CenoteAnimals;
  private readonly stage = { pos: new Vector3(), look: new Vector3(), rate: 10, shiftY: 0.04, fov: SNORKEL_FOV.wide };
  private readonly target = new Vector3();
  private readonly fade = new FrameFade((opacity) => this.host.curtain(opacity));
  private readonly dialogue = new ModeDialogue({
    say: (line) => useCenoteTour.setState({ line }),
    answer: (answer) => useCenoteTour.setState({ answer }),
    choices: (choices) => useCenoteTour.setState({ choices }),
    mic: (mic) => useCenoteTour.setState({ mic, micOn: this.dialogue.micOn }),
    animate: (seconds) => {
      if (!this.inBay) this.guide?.talk(seconds);
    },
    recordingOnly: true,
    framePlayback: true,
  });
  private player?: GameCharacter;
  private guide?: GameCharacter;
  private playerVisible = true;
  private guidePose?: { position: Vector3; yaw: number; anim: GameCharacter["anim"]; watch: GameCharacter["watch"] };
  private previousStage: CenoteTourHost["rig"]["stage"] = null;
  private readonly definition: NonNullable<ReturnType<typeof getSituation>>;
  private readonly route: NonNullable<typeof CENOTE_ROUTE>;

  constructor(private host: CenoteTourHost, private situation: string, private finish: () => void, private plan?: WildlifePlan) {
    const definition = getSituation(situation);
    if (!definition || !CENOTE_ROUTE) throw new Error("Cenote tour unavailable");
    this.definition = definition;
    this.route = CENOTE_ROUTE;
  }

  /** For a look that draws the tour itself (src/game/real/sea/tour.ts), read only: whether they are in the bay, the animals and their clock. */
  get view() { return { bay: this.inBay, wild: this.fauna?.group ?? null, time: this.wildlifeTime }; }

  start() {
    const guide = this.host.guide();
    if (!guide) throw new Error("Cenote guide unavailable");
    this.guide = guide;
    const player = this.player = this.host.player();
    this.playerVisible = player.root.visible;
    this.previousStage = this.host.rig.stage;
    this.active = true;
    resetCenoteTour();
    this.fade.start(() => this.onDeck(), 0);
    countPlay("games", CENOTE_MODE);
  }

  controlsNpc(id: string) { return this.guide?.root.visible === true && !this.inBay && id === this.definition.npc; }

  frameStage(w: number, h: number) {
    const rig = this.host.rig;
    const portrait = w / h < 0.87;
    const deck = !this.inBay && !this.home;
    const fov = portrait ? (deck ? PORTRAIT_DECK_FOV : SNORKEL_FOV.portrait) : SNORKEL_FOV.wide;
    const lensChanged = this.stage.fov !== fov;
    this.stage.fov = fov;
    if (deck) {
      const lookY = portrait ? PORTRAIT_DECK_LOOK_Y : WIDE_DECK_LOOK_Y;
      if (lensChanged || this.stage.look.y !== lookY) {
        this.stage.look.y = lookY;
        if (rig.stage === this.stage) rig.stageSnap();
      }
    }
    if (rig.stage === this.stage) rig.applyViewShift(w, h, 0, h * this.stage.shiftY);
  }

  private snap() {
    const rig = this.host.rig;
    rig.stage = this.stage;
    rig.mode = "stage";
    rig.stageSnap();
    this.player!.root.visible = false;
  }

  private onDeck() {
    const { deck, deckLook, deckGuide } = this.route;
    const [x, z] = deck;
    this.host.place(x, z, -Math.PI / 2);
    const guide = this.guide!;
    this.guidePose = { position: guide.root.position.clone(), yaw: guide.root.rotation.y, anim: guide.anim, watch: guide.watch };
    guide.root.position.set(deckGuide[0], floorY(...deckGuide), deckGuide[1]);
    guide.root.rotation.y = Math.atan2(x - deckGuide[0], z - deckGuide[1]);
    guide.watch = null;
    guide.setAnim("idle");
    this.stage.pos.set(x, floorY(x, z) + 1.53, z);
    this.stage.look.set(...deckLook);
    const portrait = this.host.rig.cam.aspect < 0.87;
    this.stage.look.y = portrait ? PORTRAIT_DECK_LOOK_Y : WIDE_DECK_LOOK_Y;
    this.stage.fov = portrait ? PORTRAIT_DECK_FOV : SNORKEL_FOV.wide;
    this.snap();
  }

  private restoreGuide() {
    if (!this.guidePose || !this.guide) return;
    this.guide.root.position.copy(this.guidePose.position);
    this.guide.root.rotation.y = this.guidePose.yaw;
    this.guide.watch = this.guidePose.watch ?? null;
    this.guide.setAnim(this.guidePose.anim);
    this.guidePose = undefined;
  }

  private atHut() {
    this.inBay = false;
    this.surface = null;
    this.home = true;
    this.host.dry();
    this.fauna?.dispose();
    this.fauna = undefined;
    const { x, y, z } = this.player!.root.position, guide = this.guide!.root.position;
    this.stage.shiftY = 0.04;
    this.stage.pos.set(x + 0.74, y + 1.44, z - 0.32);
    this.stage.look.set(guide.x, guide.y + 1.15, guide.z);
    this.snap();
    this.line("ct_home");
  }

  private line(key: string, done?: () => void) {
    this.waiting = true;
    void this.dialogue.say(this.situation, this.definition.npc, key).then(() => {
      if (this.active) {
        this.waiting = false;
        done?.();
      }
    });
  }

  private async observation(question: string, group: "spot" | "count") {
    this.waiting = true;
    const { npc } = this.definition;
    const asked = await this.dialogue.say(this.situation, npc, question);
    if (!this.active || !asked) return;
    const keys = this.definition.hints![group].items.map(({ id }) => id);
    const answer = await this.dialogue.expect(this.situation, npc, keys, undefined, CENOTE_TOUR_ACCEPT);
    if (!this.active || !answer) return;
    keepPhrases(this.situation, [answer.sentence]);
    if (answer.key === "see_where") this.gazeTarget = 0;
    if (answer.key === "see_one") {
      this.secondAt = this.wildlifeTime;
      this.countHoldUntil = this.secondAt + 3.1;
    }
    await this.dialogue.say(this.situation, npc, acknowledgments[answer.key]);
    if (this.active) this.waiting = false;
  }

  private cue(at: typeof cues[number]) {
    switch (at) {
      case CUT_TO_BAY:
        this.fade.start(() => {
          this.restoreGuide();
          this.dialogue.clearLine();
          this.inBay = true;
          this.stage.shiftY = 0.15;
        }, 0);
        break;
      case 22: this.state = "swim"; break;
      case 24: this.line("ct_fish"); break;
      case 32: this.lookStop(1); void this.observation("ct_see", "spot"); break;
      case 42: this.resume("swim"); break;
      case 49: this.line("ct_turtle"); break;
      case 52: this.lookStop(2); void this.observation("ct_howmany", "count"); break;
      case 62: this.resume("returning"); this.line("ct_back"); break;
      case CUT_TO_HUT:
        this.fade.start(() => this.atHut(), 0);
        break;
      case 76: this.finish(); break;
    }
  }

  private lookStop(index: 1 | 2) {
    this.state = "turn";
    this.stopIndex = index;
    useCenoteTour.setState({ looking: true });
  }

  private resume(state: "swim" | "returning") {
    this.state = state;
    this.stopIndex = -1;
    this.dialogue.clearLine();
    this.gazeTarget = 0;
    useCenoteTour.setState({ answer: null, looking: false });
  }

  private updateDeck(dt: number) {
    this.elapsed += dt;
    this.fade.update(dt);
    const guide = this.guide!;
    if (this.state === "deck" && this.stopIndex < 0 && this.elapsed + 1e-8 >= FIRST_DECK_LINE) {
      this.stopIndex = 0;
      if (!reducedMotion()) guide.setAnim("wave");
      this.line("ct_fresh", () => { this.freshQuiet = DECK_QUIET; });
    }
    if (this.state === "deck") {
      if (this.elapsed >= FIRST_DECK_LINE + 0.65 && guide.anim === "wave") guide.setAnim("idle");
      this.freshQuiet -= dt;
      if (!this.waiting && this.freshQuiet <= 1e-8) {
        this.state = "transit";
        this.stopIndex = -1;
        const [x, z] = this.route.shore;
        this.target.set(x, 1.25, z);
        guide.watch = this.target;
        this.line("ct_walk", () => { this.departureReady = true; });
      }
    }
    if (this.state === "transit") {
      const { x, z } = guide.root.position;
      const coast = Math.atan2(this.target.x - x, this.target.z - z);
      const delta = Math.atan2(Math.sin(coast - guide.root.rotation.y), Math.cos(coast - guide.root.rotation.y));
      guide.root.rotation.y += delta * (reducedMotion() ? 1 : Math.min(1, 3 * dt));
    }
    guide.update(dt);
  }

  update(frame: ModeFrame) {
    this.paused = frame.blocked || this.host.paused();
    const dt = Math.min(0.05, Math.max(0, frame.dt));
    if (this.paused) { this.dialogue.update(0, true); return; }
    this.dialogue.update(dt, false);
    if (!this.departureReady) {
      this.updateDeck(dt);
      return;
    }
    // The deck follows the recording. The authored bay route keeps its own landmarks.
    if (this.nextCue === 0) this.elapsed = CUT_TO_BAY;
    let left = dt;
    while (left > 1e-8 && this.active) {
      const next = cues[this.nextCue];
      const step = Math.min(left, next - this.elapsed);
      this.fade.update(step);
      this.elapsed += step;
      left -= step;
      if (this.elapsed < next - 1e-8) break;
      this.elapsed = next;
      if (next === 62 && this.wildlifeTime < this.countHoldUntil) break;
      if (this.waiting && (next === 32 || next === 42 || next === 52 || next === 62 || next === 76)) break;
      this.nextCue++;
      this.cue(next);
    }
    if (!this.active) return;
    if (this.inBay) this.swim(dt, frame.time);
    else this.guide?.update(dt);
  }

  private swim(dt: number, time: number) {
    this.wildlifeTime += dt;
    const eye = this.stage.pos;
    this.focus = approachFocus(this.elapsed, this.plan, reducedMotion());
    swimAt(this.route, Math.max(CUT_TO_BAY + CUT_SWAP, this.elapsed), time, eye, this.plan, this.focus);
    const surface = waterY(eye.x, eye.z, time);
    const submerged = surface !== null && eye.y < surface;
    if (submerged && !this.previousWet && !this.crossed) {
      this.crossed = true;
      this.washLeft = reducedMotion() ? 0 : 0.4;
      audio.cenoteEntry(richFx());
    }
    this.previousWet = submerged;
    if (this.washLeft > 0) {
      this.host.wash?.(0.38 * ease(this.washLeft / 0.4));
      this.washLeft = Math.max(0, this.washLeft - dt);
      if (!this.washLeft) this.host.wash?.(0);
    }
    this.surface = submerged ? surface : null;
    const secondPass = reducedMotion() ? Number(this.wildlifeTime >= this.secondAt) : ease((this.wildlifeTime - this.secondAt) / 1.05);
    const { aspect } = this.host.rig.cam;
    this.stage.fov = aspect < 0.87 ? SNORKEL_FOV.portrait : SNORKEL_FOV.wide;
    this.gaze += (this.gazeTarget - this.gaze) * (reducedMotion() ? 1 : Math.min(1, 12 * dt));
    const heading = aimSwim(this.route, this.elapsed, this.wildlifeTime, time, eye, this.stage.look, this.target,
      secondPass, this.gaze, viewHalfWidth(this.stage.fov, aspect));
    this.player!.root.position.set(eye.x, Math.max(floorY(eye.x, eye.z), eye.y - 1.2), eye.z);
    this.player!.root.rotation.y = heading;
    this.snap();
    if (submerged && !this.fauna) {
      this.fauna = new CenoteAnimals(this.route);
      this.host.add(this.fauna.group);
    }
    this.fauna?.update(submerged, this.wildlifeTime, time, eye, this.elapsed, secondPass);
  }

  input(input: Extract<ModeInput, { kind: "key" }>) {
    if (this.paused) return false;
    if (this.state === "turn" && (input.key === "arrowleft" || input.key === "arrowright")) {
      this.look(input.key === "arrowleft" ? 2 : -2);
      return true;
    }
    return !input.repeat && this.dialogue.key(input.key);
  }

  private look(degrees: number) {
    if (!Number.isFinite(degrees)) return;
    this.gazeTarget = Math.max(-GAZE_LIMIT, Math.min(GAZE_LIMIT, this.gazeTarget + degrees * Math.PI / 180));
  }

  action(name: string, value?: string | boolean) {
    if (this.paused) return;
    if (name === "look" && this.state === "turn" && typeof value === "string") this.look(Number(value));
    if (name === "choose" && typeof value === "string") this.dialogue.choose(value);
    if (name === "mic") this.dialogue.setMic(value === true);
  }

  snapshot(comparePass = false) {
    const camera = this.host.rig.cam, time = this.host.time(), { x, y, z } = camera.position;
    const animals = this.fauna?.inspect(camera, time) ?? [];
    // The recorder can measure the same silhouettes from the normal route pose.
    let normalPass: typeof animals | undefined;
    if (comparePass && this.fauna) {
      const neutral = camera.clone();
      const look = new Vector3();
      swimAt(this.route, this.elapsed, time, neutral.position);
      aimSwim(this.route, this.elapsed, this.wildlifeTime, time, neutral.position, look, new Vector3());
      neutral.lookAt(look);
      neutral.updateMatrixWorld();
      normalPass = this.fauna.inspect(neutral, time);
    }
    return {
      normalPass, state: this.state, stopIndex: this.stopIndex, elapsed: this.elapsed, plan: this.plan ?? null,
      crossed: this.crossed, focus: this.focus, gaze: this.gaze, secondPass: Number.isFinite(this.secondAt),
      secondAge: Number.isFinite(this.secondAt) ? this.wildlifeTime - this.secondAt : null,
      lineKey: useCenoteTour.getState().line?.key ?? null, animalCount: animals.length, animals,
      design: this.fauna?.design ?? null,
      viewer: { x, y, z, time, surfaceY: waterY(x, z, time), floorY: floorY(x, z), submerged: this.surface !== null },
    };
  }

  dispose() {
    if (!this.active) return;
    this.active = false;
    this.dialogue.cancel();
    resetCenoteTour();
    this.fade.clear();
    this.host.wash?.(0);
    this.fauna?.dispose();
    this.restoreGuide();
    this.host.rig.stage = this.previousStage;
    if (this.player) this.player.root.visible = this.playerVisible;
  }
}
