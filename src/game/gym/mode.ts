import { showNpcCaption } from "../kit/npcCaption";
import { standaloneSentence } from "../../content/phrase-context";
import { PerspectiveCamera, Vector3, type Group } from "three";
import { flushSync } from "react-dom";
import { targetLang } from "../../content/gym";
import { GYM_ENTRY } from "../../content/gym-entry";
import { GYM_LINES, type GyLineId } from "../../content/gym-lines";
import { NPCS } from "../../content/npcs";
import { loadSituation } from "../../content/situations/catalog";
import { npcVoice } from "../../content/voices";
import { microphoneHandoffState, waitForMicrophone } from "../../convo/audioFocus";
import { variety } from "../../convo/compose";
import { EDITION } from "../../edition";
import { countPlay } from "../../state/playStats";
import { useStore, type HudState } from "../../state/store";
import { PORTRAIT_PHONE, SIDEWAYS_PHONE } from "../../ui/useScreen";
import { audio } from "../audio";
import type { CameraRig } from "../camera";
import type { GameCharacter } from "../characters";
import type { ModeHost } from "../kit/host";
import { conversationLine } from "../kit/lines";
import type { ModeFrame, ModeInput } from "../kit/modes";
import { SayItRound, sayItWords, type SayItCue } from "../kit/sayIt";
import { reducedMotion, richFx } from "../quality";
import { GYM_MAT, GYM_STAGE } from "../world/gym";
import { GYM_DRAWN, type GymScene } from "./drawn";
import type { GymRoomHost } from "./entry";
import { coachRecoveryProgress, gymContacts, GymPoseRig, type GymFramePoint } from "./poses";
import { GYM_CALLS, GYM_KEYS, GYM_MOVES, GYM_THINK, GymRound } from "./round";
import { useGym, type GymCaption, type GymLine, type GymView } from "./store";

const LISTEN_MIN = 0.35, LINE_MIN = 1, FEEDBACK_MIN = 0.8;
const EPSILON = 1e-6, SLACK = 10, PORTRAIT_SIDE_CLEARANCE = 12, SIDE_CLEARANCE = 15;
const REP_LEAD = 0.034, CONTACT_HOLD = 0.16, KEY_ACCENT = 0.33;
const npc = NPCS[GYM_ENTRY.npc];
const lineIds = Object.keys(GYM_LINES) as GyLineId[];
const keys = GYM_KEYS.map(([, arrow]) => arrow.toLowerCase());
const stoppedObserving = () => {};

export async function loadGymSituation() {
  const situation = await loadSituation(GYM_ENTRY.situation);
  // PC's catalog resolves only once the selected learner table has been applied.
  return !!situation && (EDITION.id === "en" || lineIds.every((id) => !!situation.lines[id]?.[0]));
}

function composeLines() {
  const fallback = EDITION.id === "en" ? GYM_LINES : undefined;
  return Object.fromEntries(lineIds.map((key) => {
    const sentence = conversationLine(GYM_ENTRY.situation, GYM_ENTRY.npc, key, fallback, false)!;
    return [key, { key, sentence }];
  })) as Record<GyLineId, GymLine>;
}

function bindActor(ch: GameCharacter) {
  return {
    ch, pose: new GymPoseRig(ch),
    home: {
      pos: ch.root.position.clone(), rot: ch.root.rotation.clone(), scale: ch.root.scale.clone(), visible: ch.root.visible,
      anim: ch.anim, busy: ch.busy, watch: ch.watch, steady: ch.steady, attentive: ch.attentive, fidgets: ch.fidgets,
      lift: ch.lift, tuck: ch.tuck, squash: ch.squash, flip: ch.flip, bank: ch.bank, moveSpeed: ch.moveSpeed,
    },
  };
}

type Actor = ReturnType<typeof bindActor>;

function stand({ ch, pose }: Actor, at: typeof GYM_STAGE.player) {
  ch.root.position.set(at.x, 0, at.z);
  ch.root.visible = true;
  ch.setAnim("idle");
  ch.busy = ch.watch = null;
  ch.steady = ch.fidgets = false;
  ch.attentive = true;
  ch.lift = ch.tuck = ch.squash = ch.flip = ch.bank = ch.moveSpeed = 0;
  pose.stand(at.heading);
}

function restoreActor({ ch, pose, home }: Actor) {
  const { pos, rot, scale, visible, anim, ...state } = home;
  ch.root.position.copy(pos);
  ch.root.rotation.copy(rot);
  ch.root.scale.copy(scale);
  ch.root.visible = visible;
  ch.setAnim(anim);
  Object.assign(ch, state);
  pose.restore();
}

function saveCamera(rig: CameraRig) {
  const { cam } = rig;
  return {
    mode: rig.mode, stage: rig.stage, yaw: rig.yaw, pitch: rig.pitch, dist: rig.dist, viewShift: { ...rig.viewShift },
    view: cam.view ? { ...cam.view } : null, zoom: cam.zoom, fov: cam.fov, near: cam.near,
  };
}

type Voice = {
  controller: AbortController;
  deadline: number;
  muted: boolean;
  startedAt: number | null;
  result?: boolean;
};
type FrameSize = { width: number; height: number; top: number; bottom: number; portrait: boolean; compact: boolean };
type AnswerKey = { key: string; held: ReadonlySet<string> };
type Run = {
  room: Group;
  player: Actor;
  trainer: Actor;
  camera: ReturnType<typeof saveCamera>;
  stage: NonNullable<CameraRig["stage"]>;
  points: Record<"player" | "trainer", GymFramePoint[]>;
  frame: FrameSize | null;
  heading: number;
  prompt: HudState["prompt"];
  lines: Record<GyLineId, GymLine>;
  round: GymRound;
  sayIt: SayItRound;
  cue: SayItCue | null;
  unsubscribe: (() => void) | null;
  elapsed: number;
  repQueued: boolean;
  answerKey: AnswerKey | null;
  repStart: number;
  beat: number;
  contact: GymView["contact"];
  contactUntil: number;
  keyAccent: boolean;
  line: GymLine | null;
  voice: Voice | null;
  audible: boolean;
  fallback: boolean;
  revealed: boolean;
  heard: boolean;
  appliedProgress: number | null;
  readyShown: boolean;
  leaving: boolean;
  done: boolean;
};

declare global {
  interface Window {
    __gym?: {
      state(): ReturnType<GymMode["debug"]>;
      stageActors: Pick<typeof GYM_STAGE, "player" | "trainer">;
    };
  }
}

export class GymMode {
  readonly id = "gym";
  private opening: object | null = null;
  private run: Run | null = null;
  private stopObserving?: () => void;
  private probe = new PerspectiveCamera();
  private projected = new Vector3();
  private contactBeat = 0;
  private debugHook = import.meta.env.DEV ? {
    state: () => this.debug(),
    get stageActors() { return window.matchMedia(PORTRAIT_PHONE).matches ? GYM_STAGE.portraitMarks : GYM_STAGE; },
  } : undefined;

  constructor(private host: ModeHost, private world: GymRoomHost) {}

  get active() { return !!this.opening || !!this.run; }
  get modal() { return !!this.opening || !!this.run?.leaving; }
  get camera() { return this.run ? "stage" as const : undefined; }

  /** What goes on, for a scene that draws it by itself (null: no workout). */
  view(): GymScene | null {
    const run = this.run;
    if (!run) return null;
    GYM_DRAWN.hit = (contact, at) => {
      if (!this.live(run)) return;
      audio.matContact(contact, !!run.frame?.compact);
      if (run.round.phase !== "right" && run.round.phase !== "retry") return;
      const point = this.projected.copy(at).project(this.host.rig.cam);
      run.contact = { x: (point.x + 1) / 2, y: (1 - point.y) / 2, beat: ++this.contactBeat };
      run.contactUntil = run.elapsed + CONTACT_HOLD;
      this.publish(run);
    };
    const place = ({ ch }: Actor, { heading }: { heading: number }) => ({ x: ch.root.position.x, z: ch.root.position.z, heading });
    const { round } = run;
    return {
      phase: round.phase, beat: run.beat, player: round.picked, trainer: round.call.id,
      at: { player: place(run.player, GYM_STAGE.player), trainer: place(run.trainer, GYM_STAGE.trainer) },
    };
  }

  controlsNpc(id: string) {
    return id === GYM_ENTRY.npc && !!this.run && this.world.room() === this.run.room && this.world.trainer() === this.run.trainer.ch;
  }

  open(room: Group, player: GameCharacter, trainer: GameCharacter) {
    if (this.active || !this.host.owns(this.id) || !this.host.canStart(true) || this.host.rides.riding
      || this.world.room() !== room || this.world.trainer() !== trainer || this.host.player() !== player || !trainer.root.visible) return false;
    const request = this.opening = {};
    const opened = this.host.fade(() => {
      if (this.opening !== request) return;
      this.opening = null;
      if (!this.host.owns(this.id)) return;
      const { hud, conv } = useStore.getState();
      if (this.world.room() !== room || this.world.trainer() !== trainer || this.host.player() !== player
        || !trainer.root.visible || this.host.rides.riding || hud.panel || hud.glyph || conv.active) {
        this.host.left(this.id);
        return;
      }
      this.stage(room, player, trainer);
    });
    if (!opened) this.opening = null;
    return opened;
  }

  private stage(room: Group, player: GameCharacter, trainer: GameCharacter) {
    const rig = this.host.rig;
    const learner = bindActor(player), coach = bindActor(trainer);
    const camera = saveCamera(rig), heading = this.world.heading(), lines = composeLines();
    const moves = GYM_MOVES.filter((id) => {
      const line = lines[`gy_${id}`];
      const sentence = standaloneSentence(line.sentence);
      if (!sentence) return false;
      line.sentence = sentence;
      return true;
    });
    if (moves.length < 4) return;
    const prompt = useStore.getState().hud.prompt;
    this.host.prepare();
    const at = GYM_STAGE.player;
    this.world.place(at.x, at.z, at.heading);
    stand(learner, at);
    stand(coach, GYM_STAGE.trainer);
    const stage = {
      pos: new Vector3(), look: new Vector3(GYM_STAGE.look.x, GYM_STAGE.look.y, GYM_STAGE.look.z),
      rate: 8, fov: GYM_STAGE.desktop.fov, shiftY: GYM_STAGE.shiftY,
    };
    const run: Run = this.run = {
      room, player: learner, trainer: coach, camera, stage,
      points: { player: learner.pose.framePoints(), trainer: coach.pose.framePoints() },
      frame: null, heading, prompt, lines, round: new GymRound(0, moves), sayIt: new SayItRound(), cue: null, unsubscribe: null,
      elapsed: 0, repQueued: false, answerKey: null, repStart: 0, beat: 0, contact: null, contactUntil: 0, keyAccent: false,
      voice: null, line: null, audible: false, fallback: false, revealed: false, heard: false,
      appliedProgress: null, readyShown: false, leaving: false, done: false,
    };
    rig.mode = "stage";
    rig.stage = stage;
    const { width, height } = this.world.viewport();
    this.frameStage(width, height);
    useStore.getState().setHud({ prompt: null });
  }

  private inRoom(run: Run) {
    return this.world.room() === run.room && this.host.player() === run.player.ch;
  }

  private live(run: Run) {
    return this.run === run && !run.leaving && this.host.owns(this.id) && this.inRoom(run) && this.world.trainer() === run.trainer.ch;
  }

  private caption(run: Run): GymCaption | null {
    const { phase, call, helpLevel } = run.round;
    const began = run.voice?.startedAt;
    const heard = run.heard || (began != null && run.elapsed - began + EPSILON >= LISTEN_MIN);
    const line = run.lines[`gy_${call.id}`];
    if (phase === "choose") {
      if (run.revealed || run.fallback || helpLevel === 0) return { line, detail: "full" };
      if (helpLevel === 1) return { line, detail: "target" };
    }
    if ((phase === "listen" || phase === "retry") && heard && (run.revealed || run.fallback)) return { line, detail: "full" };
    return null;
  }

  private publish(run: Run) {
    const { round } = run, { phase, call, helpLevel } = round;
    const hasCall = phase === "listen" || phase === "choose" || phase === "right" || phase === "retry";
    const cue = phase === "choose" ? run.cue : null;
    useGym.setState({ view: {
      phase, index: round.index + 1, total: GYM_CALLS, callId: hasCall ? call.id : null, options: hasCall ? call.options : [],
      caption: this.caption(run), line: phase === "listen" ? null : run.line,
      feedback: phase === "right" || phase === "retry" ? phase : null, picked: round.picked,
      highlight: phase === "choose" && helpLevel === 0 && (round.repairing || run.elapsed + EPSILON >= GYM_THINK) ? call.id : null,
      helpLevel,
      retryTarget: phase === "retry" && run.elapsed + EPSILON < round.poseDuration ? call.id : null,
      keyAccent: phase === "choose" && run.keyAccent ? call.id : null,
      repeat: round.canRepeat(run.elapsed) ? round.picked : null,
      repeatQueued: run.repQueued ? round.picked : null,
      marks: round.marks, contact: run.contact,
      audible: run.audible, fallback: run.fallback, revealed: run.revealed, score: round.score(run.sayIt.count), ratio: round.ratio,
      sayIt: cue, micStatus: cue?.getSnapshot() ?? null, observeFrame: this.observeFrame,
    } });
  }

  private closeCue(run: Run) {
    run.unsubscribe?.();
    run.unsubscribe = null;
    run.sayIt.close();
  }

  private openCue(run: Run) {
    // Keep an awarded cue through replay and retry, with its recognition attempt closed.
    if (run.cue?.awarded) return;
    const id = run.round.call.id;
    const target = sayItWords([run.lines[`gy_${id}`].sentence.en],
      run.round.moves.filter((move) => move !== id).map((move) => run.lines[`gy_${move}`].sentence.en));
    const selected = variety();
    const lang = EDITION.id !== "es" || selected === "default" ? targetLang : selected === "spain" ? "es-ES" : "es-419";
    run.cue = run.sayIt.open({ ...target, lang });
    run.unsubscribe = run.cue.subscribe(() => {
      if (this.live(run) && run.round.phase === "choose") this.publish(run);
    });
  }

  private cancelVoice(run: Run) {
    const voice = run.voice;
    run.voice = null;
    if (voice && voice.result === undefined) voice.controller.abort();
  }

  private speak(run: Run, key: GyLineId) {
    this.closeCue(run);
    this.cancelVoice(run);
    const line = run.line = run.lines[key];
    run.elapsed = 0;
    run.contact = null;
    run.keyAccent = false;
    const voice = npcVoice(npc), speed = npc.speed ?? 1, say = line.sentence.say;
    const slow = !!useStore.getState().settings.slowVoice;
    const duration = (audio.clipDuration(voice, speed, say) ?? 0) / (slow ? 0.82 : 1);
    const request: Voice = run.voice = {
      controller: new AbortController(), deadline: Math.max(2.4, duration + 0.75),
      muted: audio.volume <= 0, startedAt: null,
    };
    const current = () => run.voice === request && request.result === undefined && this.live(run);
    const settle = (ok: boolean) => { if (current()) request.result = ok; };
    const play = () => {
      if (!current()) return;
      request.startedAt = run.elapsed;
      request.deadline += run.elapsed;
      const finishCaption = showNpcCaption({ ...line, situationId: GYM_ENTRY.situation, speakerId: GYM_ENTRY.npc }, duration);
      try {
        void audio.play(voice, speed, say, {
          optional: true, recordingOnly: true, signal: request.controller.signal, slow, male: npc.gender === "m",
        }).then((ok) => { if (ok) finishCaption?.(); settle(ok); }, () => settle(false));
      } catch { settle(false); }
    };
    // Commit the closed dock before playback can start, including on the frame that ends recovery.
    if (run.round.phase === "listen" || run.round.phase === "closing") flushSync(() => this.publish(run));
    else this.publish(run);
    if (microphoneHandoffState().captures) void waitForMicrophone().then(play);
    else play();
  }

  private lineFinished(run: Run) {
    const request = run.voice;
    if (!request || request.result !== undefined) return true;
    if (!request.muted && audio.volume > 0 && run.elapsed + EPSILON < request.deadline) return false;
    request.result = false;
    request.controller.abort();
    return true;
  }

  private listen(run: Run) {
    run.audible = run.heard = false;
    this.speak(run, `gy_${run.round.call.id}`);
  }

  private clearCall(run: Run) {
    run.cue = null;
    run.answerKey = null;
    run.revealed = run.fallback = run.audible = run.heard = false;
  }

  private startRound(run: Run, again: boolean) {
    if (!this.host.canStart(true)) return;
    if (again) {
      this.closeCue(run);
      run.round = new GymRound(run.round.number + 1, run.round.moves);
      run.sayIt = new SayItRound();
      this.clearCall(run);
    }
    if (!run.round.start()) return;
    countPlay("games", "gym");
    this.speak(run, "gy_intro");
  }

  action(name: string, value?: string | boolean) {
    const run = this.run;
    if (!run || !this.live(run)) return;
    const { round } = run;
    if (name === "exit") this.exit(false);
    else if (name === "start" && round.phase === "ready" && run.readyShown) this.startRound(run, false);
    else if (name === "again" && round.phase === "score") this.startRound(run, true);
    else if (name === "done" && round.completed === GYM_CALLS) {
      this.exit(false);
    } else if (name === "reveal" && !run.revealed && (round.phase === "listen" || round.phase === "choose")) {
      run.revealed = true;
      this.publish(run);
    } else if (name === "replay" && round.phase === "choose" && round.listen()) {
      this.listen(run);
    } else if (name === "pick" && typeof value === "string") this.pick(run, value);
  }

  private pick(run: Run, value: string, key: AnswerKey | null = null) {
    const { round } = run;
    if (round.pick(value)) {
      run.answerKey = key;
      run.repQueued = false;
      run.repStart = 0;
      run.beat++;
      this.pose(run, 0, REP_LEAD);
      audio.sfx(round.phase === "retry" ? "gymWrong" : "gymRight");
      const line = round.phase === "retry" ? "gy_retry" : round.index % 2 ? "gy_right_b" : "gy_right_a";
      this.speak(run, line);
      return;
    }
    const answer = run.answerKey;
    // A new keydown of the original key has already passed the auto-repeat guard.
    if (answer && key?.key !== answer.key && answer.held.has(answer.key)) return;
    if (round.repeat(value, run.elapsed)) {
      run.repQueued = true;
      this.publish(run);
    }
  }

  input(input: ModeInput) {
    if (input.kind !== "key") return this.active;
    const { key, repeat, held } = input;
    if (key === "escape") {
      if (!repeat) { input.keys.clear(); this.exit(false); }
      return true;
    }
    let slot = keys.indexOf(key);
    if (slot < 0 && key.length === 1 && key >= "1" && key <= "4") slot = Number(key) - 1;
    if (slot < 0) return false;
    const run = this.run;
    if (!repeat && run && this.live(run)) this.pick(run, run.round.call.options[slot], held ? { key, held } : null);
    return true;
  }

  update({ dt, blocked }: ModeFrame) {
    const run = this.run;
    if (!run) return;
    if (!this.host.owns(this.id) || !this.inRoom(run) || this.world.trainer() !== run.trainer.ch) {
      this.exit(true);
      return;
    }
    if (run.leaving || (blocked && run.round.phase === "ready")) this.pose(run, dt, 1);
    else if (!blocked) this.step(run, dt);
  }

  private pose(run: Run, dt: number, progress: number, reduced = reducedMotion(), rich = progress < 1 && this.richPose(run)) {
    const active = progress + EPSILON < 1;
    const { id } = run.round.call;
    const coachProgress = active && !reduced ? coachRecoveryProgress(id, progress, run.round.poseDuration) : progress;
    run.player.pose.tick(dt, active ? run.round.picked : null, progress, rich, reduced);
    run.trainer.pose.tick(dt, active ? id : null, coachProgress, rich, reduced, true);
    run.appliedProgress = active ? progress : null;
  }

  private richPose(run: Run) {
    return !run.frame?.compact && useStore.getState().settings.quality === "high"
      && typeof window !== "undefined" && !!window.matchMedia && richFx();
  }

  private stepRep(run: Run, previous: number, dt: number) {
    const { round, elapsed } = run, duration = round.poseDuration;
    const reduced = reducedMotion(), rich = this.richPose(run);
    let changed = false;
    if (run.contact && elapsed >= run.contactUntil) {
      run.contact = null;
      changed = true;
    }
    const cross = (start: number) => {
      if (rich && (round.call.id === "pushups" || round.call.id === "lunges") && round.phase === "right"
        && previous + EPSILON < start + 0.72 * duration && elapsed + EPSILON >= start + 0.72 * duration) {
        audio.sample(useStore.getState().progress.profile?.gender === "m" ? "gymEffortM" : "gymEffortF");
      }
      if (!GYM_DRAWN.on) for (const [progress, contact] of gymContacts(round.call.id)) {
        const at = start + progress * duration;
        if (previous + EPSILON >= at || elapsed + EPSILON < at) continue;
        audio.matContact(contact, !!run.frame?.compact);
        // Keep the mark on the planted foot or palm even when a frame arrives late.
        run.trainer.pose.tick(0, round.call.id, progress, rich, reduced);
        const point = run.trainer.pose.contactPoint(contact, this.projected).project(this.host.rig.cam);
        run.contact = { x: (point.x + 1) / 2, y: (1 - point.y) / 2, beat: ++this.contactBeat };
        run.contactUntil = elapsed + CONTACT_HOLD;
        changed = true;
      }
    };
    cross(run.repStart);
    if (run.repQueued && elapsed + EPSILON >= duration) {
      run.repQueued = false;
      run.repStart = duration;
      run.beat++;
      cross(run.repStart);
    }
    const progress = Math.max(REP_LEAD, (elapsed - run.repStart) / duration);
    this.pose(run, dt, progress, reduced, rich);
    return changed;
  }

  private step(run: Run, dt: number) {
    const previous = run.elapsed;
    run.elapsed += dt;
    const { round, elapsed } = run;
    switch (round.phase) {
      case "ready":
        this.pose(run, dt, 1);
        if (!run.readyShown) {
          run.readyShown = true;
          if (this.debugHook && typeof window !== "undefined") window.__gym = this.debugHook;
          this.publish(run);
        }
        break;
      case "intro":
        this.pose(run, dt, 1);
        if (elapsed + EPSILON >= LINE_MIN && this.lineFinished(run) && round.listen()) this.listen(run);
        break;
      case "listen": {
        this.pose(run, dt, 1);
        const began = run.voice?.startedAt ?? 0;
        if (elapsed - began + EPSILON < LISTEN_MIN) break;
        if (this.lineFinished(run)) {
          const request = run.voice;
          run.audible = !!request?.result && !request.muted && audio.volume > 0;
          run.fallback ||= !run.audible;
          run.heard = true;
          round.choose();
          run.elapsed = 0;
          run.keyAccent = round.repairing;
          run.line = null;
          this.openCue(run);
          this.publish(run);
        } else if (run.revealed && run.voice?.startedAt != null && previous - began + EPSILON < LISTEN_MIN) {
          this.publish(run);
        }
        break;
      }
      case "choose":
        this.pose(run, dt, 1);
        if (run.keyAccent && elapsed >= KEY_ACCENT) {
          run.keyAccent = false;
          this.publish(run);
        } else if (!round.repairing && round.helpLevel === 0 && previous + EPSILON < GYM_THINK
          && elapsed + EPSILON >= GYM_THINK) this.publish(run);
        break;
      case "right":
      case "retry": {
        const duration = round.poseDuration;
        const changed = this.stepRep(run, previous, dt);
        // Start the gap under the rep. Praise can keep playing past the landing.
        const gapStart = run.repStart + Math.max(0, duration - round.gap);
        const end = Math.max(run.repStart + duration, gapStart + round.gap, FEEDBACK_MIN);
        if (elapsed + EPSILON < end || !this.lineFinished(run)) {
          if (changed || (round.phase === "right" && previous + EPSILON < duration && elapsed + EPSILON >= duration)) {
            this.publish(run);
          }
          break;
        }
        if (round.phase === "retry") {
          round.listen();
          this.listen(run);
        } else {
          const next = round.next();
          this.clearCall(run);
          if (next) this.listen(run);
          else this.speak(run, "gy_end");
        }
        break;
      }
      case "closing":
        this.pose(run, dt, 1);
        if (elapsed + EPSILON >= LINE_MIN && this.lineFinished(run)) {
          round.finish();
          run.line = null;
          audio.sfx("gymFinish");
          this.publish(run);
        }
        break;
    }
  }

  frameStage(width: number, height: number) {
    const run = this.run;
    if (!run || run.leaving) return;
    const frame = run.frame;
    if (frame?.width === width && frame.height === height) return;
    this.frameView(run, width, height, frame?.top ?? 0, frame ? height - (frame.height - frame.bottom) : height);
  }

  private observeFrame = (viewport: HTMLElement, header: HTMLElement | null, dock: HTMLElement | null) => {
    const run = this.run;
    if (!run || run.leaving) return stoppedObserving;
    this.stopObserving?.();
    let observing = true;
    const measure = () => {
      if (!observing || this.run !== run || run.leaving) return;
      const area = viewport.getBoundingClientRect();
      this.frameView(run, area.width, area.height,
        header ? header.getBoundingClientRect().bottom - area.top : 0,
        dock ? dock.getBoundingClientRect().top - area.top : area.height);
    };
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(viewport);
    if (header) observer?.observe(header);
    if (dock && dock !== header) observer?.observe(dock);
    window.addEventListener("resize", measure);
    const stop = this.stopObserving = () => {
      if (!observing) return;
      observing = false;
      observer?.disconnect();
      window.removeEventListener("resize", measure);
      if (this.stopObserving === stop) this.stopObserving = undefined;
    };
    measure();
    return stop;
  };

  private frameView(run: Run, width: number, height: number, top: number, bottom: number) {
    if (width <= 2 * SLACK || height <= 2 * SLACK) return;
    top = Math.max(0, top);
    bottom = Math.min(height, bottom);
    if (bottom - top <= 2 * SLACK) return;
    const old = run.frame;
    if (old && old.width === width && old.height === height && old.top === top && old.bottom === bottom) return;
    const portrait = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia(PORTRAIT_PHONE).matches : width <= 600 && height > width;
    const sideways = typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia(SIDEWAYS_PHONE).matches : height <= 520 && width > height;
    const marks = portrait ? GYM_STAGE.portraitMarks : GYM_STAGE;
    const actors = ["player", "trainer"] as const;
    if (old?.portrait !== portrait) for (const role of actors) {
      run[role].ch.root.position.x = marks[role].x;
      run[role].ch.root.position.z = marks[role].z;
    }
    run.frame = { width, height, top, bottom, portrait, compact: portrait || sideways };
    const { rig } = this.host, { stage } = run;
    const at = portrait ? GYM_STAGE.portrait : GYM_STAGE.desktop;
    stage.pos.set(at.x, at.y, at.z);
    stage.fov = at.fov;
    const probe = this.probe;
    probe.aspect = width / height;
    probe.fov = at.fov;
    probe.position.copy(stage.pos);
    probe.lookAt(stage.look);
    probe.updateMatrixWorld();
    probe.updateProjectionMatrix();
    let left = Infinity, right = -Infinity, low = Infinity, high = -Infinity;
    const { projected } = this, lens = probe.projectionMatrix.elements;
    for (const role of actors) for (const point of run.points[role]) {
      projected.copy(point.at);
      projected.x += marks[role].x - GYM_STAGE[role].x;
      projected.z += marks[role].z - GYM_STAGE[role].z;
      projected.applyMatrix4(probe.matrixWorldInverse);
      const r = point.radius, depth = -projected.z;
      // Project the nearest and farthest corners of each extremity's bounds.
      const near = depth - r, far = depth + r;
      const x0 = projected.x - r, x1 = projected.x + r, y0 = projected.y - r, y1 = projected.y + r;
      left = Math.min(left, x0 * lens[0] / (x0 < 0 ? near : far));
      right = Math.max(right, x1 * lens[0] / (x1 > 0 ? near : far));
      low = Math.min(low, y0 * lens[5] / (y0 < 0 ? near : far));
      high = Math.max(high, y1 * lens[5] / (y1 > 0 ? near : far));
    }
    const side = portrait ? PORTRAIT_SIDE_CLEARANCE : SIDE_CLEARANCE;
    const zoom = Math.min(1.4, (width - 2 * side) / (Math.max(-left, right) * width),
      (bottom - top - 2 * SLACK) / ((high - low) * height / 2));
    stage.shiftY = GYM_STAGE.shiftY + (1 - (top + bottom) / height) / 2 - (low + high) * zoom / 4;
    rig.cam.aspect = width / height;
    rig.cam.zoom = zoom;
    rig.stageSnap();
    rig.applyViewShift(width, height, 0, stage.shiftY * height);
    rig.cam.position.copy(probe.position);
    rig.cam.quaternion.copy(probe.quaternion);
    rig.cam.updateMatrixWorld();
  }

  exit(immediate: boolean) {
    if (this.opening) {
      this.opening = null;
      if (this.host.owns(this.id)) this.host.left(this.id);
    }
    const run = this.run;
    if (!run || (run.leaving && !immediate)) return;
    if (!immediate) run.done = run.round.completed === GYM_CALLS;
    run.leaving = true;
    this.closeCue(run);
    this.cancelVoice(run);
    this.stopObserving?.();
    if (this.debugHook && typeof window !== "undefined" && window.__gym === this.debugHook) delete window.__gym;
    if (immediate || !this.inRoom(run) || !this.host.fade(() => this.restore(run, true))) this.restore(run, !immediate);
  }

  private restore(run: Run, save: boolean) {
    if (this.run !== run) return;
    this.run = null;
    const sameRoom = this.world.room() === run.room;
    const playerHere = sameRoom && this.host.player() === run.player.ch;
    if (sameRoom) restoreActor(run.trainer);
    if (playerHere) {
      const { pos } = run.player.home;
      this.world.place(run.done ? GYM_MAT.x : pos.x, run.done ? GYM_MAT.z : pos.z, run.heading);
      restoreActor(run.player);
      if (run.done) run.player.ch.root.position.set(GYM_MAT.x, 0, GYM_MAT.z);
      useStore.getState().setHud({ prompt: run.done ? null : run.prompt });
    }
    const { rig } = this.host;
    if (rig.stage === run.stage) {
      const { camera } = run;
      rig.stage = playerHere ? camera.stage : null;
      rig.mode = camera.mode;
      rig.yaw = camera.yaw;
      rig.pitch = camera.pitch;
      rig.dist = camera.dist;
      Object.assign(rig.viewShift, camera.viewShift);
      if (playerHere) {
        rig.target.copy(run.player.ch.root.position);
        rig.snap();
        rig.update(0, run.heading, false, true, false);
      }
      const { view, zoom, fov, near } = camera;
      Object.assign(rig.cam, { view, zoom, fov, near });
      rig.cam.updateProjectionMatrix();
      rig.cam.updateMatrixWorld();
    }
    useGym.setState({ view: null });
    if (this.host.owns(this.id)) this.host.left(this.id);
    if (save && playerHere) this.world.savePlace();
  }

  debug() {
    const run = this.run;
    if (!run || run.leaving) return null;
    const { round } = run, { picked } = round;
    return {
      phase: round.phase, index: round.index + 1, callId: round.call.id, options: [...round.call.options],
      helpLevel: round.helpLevel, score: round.score(run.sayIt.count),
      pose: run.appliedProgress !== null && picked ? { player: picked, trainer: round.call.id, progress: run.appliedProgress } : null,
      audible: run.audible, fallback: run.fallback, revealed: run.revealed,
    };
  }
}
