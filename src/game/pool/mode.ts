import type { Sentence } from "../../convo/compose";
import { captionPoolVoice } from "./caption";
import * as THREE from "three";
import { NPCS } from "../../content/npcs";
import { POOL_LINES } from "../../content/pool-lines";
import { prefetchSituations } from "../../content/situations/catalog";
import { npcVoice } from "../../content/voices";
import { countPlay } from "../../state/playStats";
import { sitProgress } from "../../state/progress";
import { useStore } from "../../state/store";
import { L } from "../../ui/i18n";
import { audio } from "../audio";
import type { GameCharacter } from "../characters";
import type { KitLine } from "../kit/dialogue";
import type { ModeHost } from "../kit/host";
import type { ActorTalk, ActingTarget } from "../talkNatural/binding";
import { conversationLine } from "../kit/lines";
import type { GameMode, ModeFrame, ModeInput } from "../kit/modes";
import { PadButton } from "../padButtons";
import { keepPhrases, PhraseRun } from "../kit/phrases";
import { isPhoneDevice, reducedMotion, richFx } from "../quality";
import { Wading } from "../water";
import { rand } from "../world/util";
import { HOTEL_POOL, HOTEL_POOL_ENABLED, hotelPoolBed, hotelPoolKidY, POOL_CENTER, POOL_CIRCLE, POOL_ENTRY, POOL_KIDS, POOL_SITUATION, type PoolKid } from "../world/pool";
import { catchPoint, CONTACT_SECONDS, courtPoint, DIRECTION_LOOKBACK, DIRECTION_PULSE, flightPosition, followedDirection, nextFlight, PoolRound, SPLASH_SECONDS, type Direction, type Flight, type PoolEvent, type Receiver } from "./logic";
import { poolCalls, poolCallGloss, POOL_EXIT, type PoolCall } from "./calls";
import { poolSave, resetPoolUi, usePool } from "./store";

type Phase = "entering" | "opening" | "play" | "closing" | "result";
type CueSlot = "cue" | "aside";
type Cue = { key: string; speaker: PoolKid; at: number; hold: number; slot: CueSlot };
type Voice = { sentence?: Sentence; count: boolean; expires: number; key: string; speaker: PoolKid; voice: string; speed: number; say: string; seconds: number; male: boolean };
const handY: Record<PoolKid, number> = { vale: 0.58, diego: 0.70, santi: 0.64 };
const paddlePhase: Record<Receiver, number> = { learner: 1.5, vale: 0, diego: 2.6, santi: 4.3 };
/** Where another way of drawing the pool puts the camera and ball (the realistic look, src/game/real/pool/); empty: as it is. */
export const POOL_VIEW: { frame?: (stage: { pos: THREE.Vector3; look: THREE.Vector3 }, portrait: boolean) => void; ball?: (out: THREE.Vector3) => void } = {};

const moveKeys = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);
const catchReach = 0.54;
const ballRadius = 0.25;
const phraseKeys = new Set(["pl_tuya", "pl_mia", "pl_arriba", "pl_cuidado", "pl_otra", "pl_casi", "pl_cayo", "pl_record"]);

function ballMesh() {
  const sphere = new THREE.SphereGeometry(ballRadius, 16, 10);
  const geometry = sphere.toNonIndexed();
  sphere.dispose();
  const uv = geometry.attributes.uv, colors: number[] = [];
  const palette = ["#f27664", "#fff3de", "#32bec9", "#fff3de", "#f8bf4d", "#fff3de", "#4890ce", "#fff3de"].map((hex) => new THREE.Color(hex));
  for (let i = 0; i < uv.count; i += 3) {
    const u = (uv.getX(i) + uv.getX(i + 1) + uv.getX(i + 2)) / 3;
    const v = (uv.getY(i) + uv.getY(i + 1) + uv.getY(i + 2)) / 3;
    const color = palette[v < 0.1 || v > 0.9 ? 1 : Math.min(7, Math.floor(u * 8))];
    for (let vertex = 0; vertex < 3; vertex++) colors.push(color.r, color.g, color.b);
  }
  geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  const ball = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ball.name = "hotel-pool-ball";
  return ball;
}

export function createPoolMode(host: ModeHost) {
  return HOTEL_POOL_ENABLED ? new PoolMode(host) : null;
}

function splashRings() {
  // Two crests spreading from one contact point, drawn together above the water.
  const geometry = new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { spread: { value: 0 }, strength: { value: 0 }, aim: { value: 0 }, ready: { value: 0 }, credit: { value: 0 }, shadow: { value: 0 }, shadeAt: { value: new THREE.Vector2() } },
    vertexShader: `varying vec2 offset;
      void main() { offset = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 offset; uniform float spread, strength, aim, ready, credit, shadow; uniform vec2 shadeAt;
      void main() {
        float r = length(offset) + 0.012 * sin(offset.x * 17.0) * cos(offset.y * 13.0);
        float edge = r - (0.22 + 0.96 * spread);
        float outer = 1.0 - smoothstep(0.015, 0.055, abs(edge));
        float inner = 1.0 - smoothstep(0.01, 0.045, abs(edge + 0.14 + 0.08 * spread));
        if (aim > 0.5) {
          float radius = mix(0.25, 0.8, spread);
          float ring = 1.0 - smoothstep(0.015, 0.042, abs(r - radius));
          float outline = 1.0 - smoothstep(0.035, mix(0.075, 0.092, ready), abs(r - radius));
          float center = 1.0 - smoothstep(0.032, 0.064, r);
          float cardinal = 1.0 - smoothstep(0.075, 0.13, min(abs(offset.x), abs(offset.y)));
          float marks = ready * cardinal * (1.0 - smoothstep(0.014, 0.045, abs(r - 0.47)));
          float creditRim = credit * (1.0 - smoothstep(0.01, 0.05, abs(r - radius - 0.12)));
          float signal = max(max(ring, center), max(marks, creditRim));
          float shade = shadow * (1.0 - smoothstep(0.04, 0.29, length(offset - shadeAt)));
          vec3 mint = mix(vec3(0.48, 1.0, 0.94), vec3(0.77, 1.0, 0.99), credit);
          vec3 color = mix(vec3(0.008, 0.045, 0.055), mix(mint, vec3(1.0, 0.71, 0.26), ready), signal);
          gl_FragColor = vec4(color, max(max(outline * 0.7, signal), shade) * strength);
        } else {
          gl_FragColor = vec4(0.77, 0.99, 0.96, (outer + inner * 0.58) * strength);
        }
        #include <colorspace_fragment>
      }`,
  });
  const rings = new THREE.Mesh(geometry, material);
  rings.renderOrder = 3;
  rings.name = "hotel-pool-rings";
  rings.visible = false;
  return rings;
}

class PoolMode implements GameMode {
  readonly id = "pool";
  readonly cleanScreen = "menu";
  readonly exitLabel = POOL_EXIT;
  private phase: Phase | null = null;
  private round: PoolRound | null = null;
  private clock = 0;
  private nextPhaseAt = 0;
  private taught = false;
  private firstPass = true;
  private helpLevel = 0;
  private notice: "wrong" | "timing" | null = null;
  private noticeUntil = 0;
  private cues: Cue[] = [];
  private cueUntil = { cue: 0, aside: 0 };
  private voices: Voice[] = [];
  private voiceUntil = 0;
  private directionVoiceUntil = 0;
  private voiceRun = 0;
  private playingVoice = false;
  private returnVoice: "catch" | "good" | null = null;
  private praisePending = false;
  private movementKeys: Set<string> | null = null;
  private move = new THREE.Vector2();
  private ripple = new THREE.Vector2();
  private wadeStep = 0;
  private speed = 0;
  private aim: ReturnType<typeof catchPoint> | null = null;
  private previousDirection?: Direction;
  private directionOnset: number | null = null;
  private directionOrigin: { x: number; z: number } | null = null;
  private directionRead = false;
  private directionPulseUntil = 0;
  private catchCalled = false;
  private callUntil = 0;
  private pulseUntil = 0;
  private personalUntil = 0;
  private swingFrom = new THREE.Vector3();
  private acting?: ActorTalk;
  private learnerPose?: Pick<GameCharacter, "poolPose" | "seatY" | "wading" | "watch" | "steady" | "attentive" | "moveSpeed">;
  private kept = new Map<string, KitLine>();
  private hitAt = new Map<Receiver, number>();
  private dropAt = -Infinity;
  private ball = ballMesh();
  private review: PhraseRun | null = null;
  private rings = splashRings();
  private origin = new THREE.Vector3();
  private target = new THREE.Vector3();
  private idleRandom = rand(929);
  private idle = nextFlight("vale", this.idleRandom, false);
  private idleTime = 0;
  private time = 0;
  private stage = { pos: new THREE.Vector3(), look: new THREE.Vector3(), rate: 5 };

  constructor(private host: ModeHost) {
    this.ball.visible = false;
    host.add(this.ball, this.rings);
  }

  get active() { return this.phase !== null; }
  get camera() { return this.phase && this.phase !== "entering" ? "stage" as const : undefined; }

  prompt(x: number, z: number) {
    const distance = Math.hypot(x - POOL_CIRCLE.learner.x, z - POOL_CIRCLE.learner.z);
    return distance < 1.55 && sitProgress(useStore.getState().progress, POOL_SITUATION).completions > 0
      ? { distance, label: L("Žaisti kamuoliu"), kind: "pool" as const }
      : null;
  }

  event(name: string) { if (name === this.id) return this.id; }

  start(option?: string) {
    if (this.active || !this.host.canStart()) return false;
    const firstServe = import.meta.env.VITE_BOOK_REVIEW === "1" && option === "review";
    prefetchSituations([POOL_SITUATION]);
    this.phase = "entering";
    const fading = this.host.fade(() => {
      if (!this.host.owns(this.id) || this.phase !== "entering") return;
      this.host.prepare();
      const learner = POOL_CIRCLE.learner;
      const player = this.host.player();
      this.learnerPose = { poolPose: player.poolPose, seatY: player.seatY, wading: player.wading,
        watch: player.watch, steady: player.steady, attentive: player.attentive, moveSpeed: player.moveSpeed };
      player.poolPose = undefined;
      this.host.place(learner.x, learner.z, Math.PI);
      player.setBackpack?.(false);
      this.host.entered(this.id);
      this.host.rig.stage = this.stage;
      this.host.rig.mode = "stage";
      this.frameCamera();
      this.host.rig.stageSnap();
      this.opening(firstServe);
    });
    if (!fading) this.phase = null;
    return fading;
  }

  private opening(firstServe = false) {
    const saved = poolSave(useStore.getState().progress);
    this.phase = "opening";
    this.clock = 0;
    this.round = null;
    this.helpLevel = Math.min(2, Math.max(0, saved.rounds - 1));
    this.notice = null;
    this.noticeUntil = 0;
    this.taught = !firstServe && !saved.rulesHeard;
    this.firstPass = true;
    this.previousDirection = undefined;
    this.aim = null;
    this.directionOnset = null;
    this.directionOrigin = null;
    this.directionPulseUntil = 0;
    this.callUntil = this.pulseUntil = this.personalUntil = 0;
    this.move.set(0, 0);
    this.wadeStep = this.speed = 0;
    this.clearCues();
    this.kept.clear();
    this.review = new PhraseRun(POOL_SITUATION);
    this.hitAt.clear();
    this.dropAt = -Infinity;
    this.holdBall("vale");
    resetPoolUi();
    if (firstServe) this.nextPhaseAt = 0;
    else if (this.taught) this.sequence(["pl_rules", "pl_rules2", "pl_start"]);
    else this.sequence(["pl_start"]);
    countPlay("games", this.id);
  }

  private sequence(keys: string[], delay = 0) {
    let at = this.clock + delay;
    for (const key of keys) {
      const text = conversationLine(POOL_SITUATION, "vale", key, POOL_LINES, false);
      const duration = text ? audio.clipDuration(npcVoice(NPCS.vale), NPCS.vale.speed ?? 1, text.say) : null;
      const readable = Math.min(3.3, 0.85 + (text?.say.length ?? 0) * 0.042);
      const hold = Math.max(readable, (duration ?? 0) / 0.82 + 0.14);
      this.schedule(key, "vale", at - this.clock, hold);
      at += hold;
    }
    this.nextPhaseAt = at;
  }

  private schedule(key: string, speaker: PoolKid, delay = 0, hold = 1, slot: CueSlot = "cue") {
    this.cues.push({ key, speaker, at: this.clock + delay, hold, slot });
  }

  private clearCues() {
    this.acting?.release();
    this.cues = [];
    this.cueUntil = { cue: 0, aside: 0 };
    this.voices = [];
    this.voiceUntil = 0;
    this.directionVoiceUntil = 0;
    this.returnVoice = null;
    this.praisePending = false;
    this.voiceRun++;
    if (this.playingVoice) audio.stop();
    this.playingVoice = false;
    usePool.setState({ cue: null, aside: null, call: null });
  }

  private tickCues() {
    if (this.praisePending && this.returnVoice !== "catch") {
      this.praisePending = false;
      this.showCall("good", 0.58);
    }
    // A clean return reserves the voice channel for Vale's catch call and Diego's praise.
    const returning = this.praisePending || this.returnVoice === "good";
    const ui = usePool.getState();
    for (const slot of ["cue", "aside"] as const) {
      if (ui[slot] && this.clock >= this.cueUntil[slot]) usePool.setState({ [slot]: null });
    }
    const due = returning ? [] : this.cues.filter((cue) => cue.at <= this.clock).sort((a, b) => a.at - b.at);
    if (due.length) this.cues = this.cues.filter((cue) => cue.at > this.clock);
    for (const { key, speaker, hold, slot } of due) {
      const sentence = conversationLine(POOL_SITUATION, speaker, key, POOL_LINES, false);
      if (!sentence) continue;
      const line = { key, sentence };
      this.cueUntil[slot] = this.clock + hold;
      this.review?.add(sentence);
      usePool.setState({ [slot]: line });
      if (phraseKeys.has(key)) this.kept.set(key, line);
      const { slowVoice, volume } = useStore.getState().settings;
      const npc = NPCS[speaker], voice = npcVoice(npc), speed = npc.speed ?? 1;
      const seconds = audio.clipDuration(voice, speed, sentence.say);
      if (seconds && volume > 0) {
        const count = slot === "aside" && /^pl_n\d+$/.test(key);
        if (slot === "cue" && this.phase === "play") this.voices = this.voices.filter((line) => !line.count);
        const next = { key, speaker, voice, speed, sentence, say: sentence.say, seconds: seconds / (slowVoice ? 0.82 : 1),
          male: npc.gender === "m", count, expires: this.clock + hold };
        if (this.quietForDirection(next.seconds)) continue;
        if (slot === "cue" && this.phase === "play") this.speak(next);
        else this.voices.push(next);
      }
    }
    if (ui.call && !returning && (this.clock >= this.callUntil
      || (ui.call === "catch" && !this.round?.catchCallable(this.inRange) && this.round?.phase !== "contact"))) {
      usePool.setState({ call: null });
    }
    if (!returning && this.clock >= this.voiceUntil) {
      const next = this.voices.shift();
      if (next && this.clock < next.expires && !this.quietForDirection(next.seconds)) this.speak(next);
    }
  }

  private quietForDirection(seconds: number) {
    if (this.clock < this.directionVoiceUntil) return true;
    const round = this.round;
    return this.phase === "play" && round?.phase === "rally" && round.flight.to === "learner"
      && this.directionOnset === null && round.phaseTime + seconds + 0.08 > round.directionCueAt;
  }

  private speak(next: Voice, call?: PoolCall) {
    const finishCaption = captionPoolVoice(next.key, next.speaker, next.seconds, call, next.sentence);
    const run = ++this.voiceRun;
    this.voiceUntil = this.clock + next.seconds + 0.08;
    this.playingVoice = true;
    this.returnVoice = call === "catch" || call === "good" ? call : null;
    const actor = this.host.npc?.(next.speaker);
    const target: ActingTarget | undefined = actor && this.host.owns(this.id) ? {
      actor, id: next.speaker, motion: "head", action: () => this.phase === "play"
        || (actor.poolPose?.reach ?? 0) > 0.14 || (actor.poolPose?.laugh ?? 0) > 0.1 || (actor.poolPose?.surprise ?? 0) > 0.1,
    } : undefined;
    const acting = target && (this.acting ??= this.host.acting?.());
    const line = target && acting?.speak(target, next.key, next.say, next.seconds, true);
    if (line) acting?.listen(target, this.phase === "opening" || this.phase === "closing");
    const slow = useStore.getState().settings.slowVoice;
    const exact = audio.clipDuration(next.voice, next.speed, next.say);
    const fallback = () => call ? audio.playPoolCall(poolCalls[call].sample, slow, line?.owner) : Promise.resolve(false);
    const current = () => this.voiceRun === run && this.phase === "play" && usePool.getState().call === call;
    const playback = !call || exact
      ? audio.play(next.voice, next.speed, next.say, { slow, male: next.male, optional: true, recordingOnly: !!call, visual: line?.owner })
      : fallback();
    void playback.then(async (played) => {
      if (!played && call && exact && current()) played = await fallback();
      if (played) finishCaption?.();
      acting?.finish(line);
      if (!played && call && current()) audio.sfx("poolCall", call === "no" ? 0.58 : 0.8);
      if (this.voiceRun === run) {
        this.playingVoice = false;
        this.returnVoice = null;
      }
    });
  }

  private showCall(key: PoolCall, hold: number, direction = false) {
    if (poolCallGloss(key) === null) return;
    const { speaker, text, duration } = poolCalls[key];
    const npc = NPCS[speaker], speed = npc.speed ?? 1;
    const voice = npcVoice(npc);
    const { slowVoice, volume } = useStore.getState().settings;
    const seconds = (audio.clipDuration(voice, speed, text) ?? duration) / (slowVoice ? 0.82 : 1);
    this.callUntil = this.clock + Math.max(hold, seconds + 0.08);
    usePool.setState({ call: key });
    if (direction) this.directionVoiceUntil = this.clock + seconds + 0.08;
    if (volume > 0 && (direction || key === "catch" || key === "good" || this.clock >= this.directionVoiceUntil)) {
      this.speak({ key, speaker, voice, speed, say: text, seconds,
        male: npc.gender === "m", count: false, expires: this.callUntil }, key);
    }
  }

  cueAnchor(speaker: PoolKid, out: THREE.Vector3) {
    const kid = this.host.npc?.(speaker);
    if (!kid) return null;
    if (kid.headPosition) kid.headPosition(out);
    else out.copy(kid.root.position).y += kid.height * 0.9;
    out.y += 0.17;
    return out.project(this.host.rig.cam);
  }

  projectBall(out: THREE.Vector3) {
    if (!this.ball.visible) return 0;
    const camera = this.host.rig.cam;
    out.copy(this.ball.position);
    POOL_VIEW.ball?.(out);
    out.applyMatrix4(camera.matrixWorldInverse);
    const depth = Math.max(camera.near, -out.z);
    // Bound the sphere's nearest edge, including the perspective shift away from center.
    const offAxis = Math.max(Math.abs(out.x), Math.abs(out.y)) / depth;
    const radius = ballRadius * Math.hypot(1, offAxis) * camera.projectionMatrix.elements[5] / Math.max(camera.near, depth - ballRadius);
    out.applyMatrix4(camera.projectionMatrix);
    return radius;
  }

  private frameCamera() {
    const { x, z } = POOL_CENTER;
    const portrait = this.host.portrait();
    this.stage.pos.set(x + 2.8, portrait ? 5.4 : 4.9, z + (portrait ? 5.9 : 5.05));
    this.stage.look.set(x, portrait ? 0.40 : 0.60, z);
    POOL_VIEW.frame?.(this.stage, portrait);
  }

  private placeBall(flight: Flight, seconds: number, from: THREE.Vector3) {
    const { travel, lift } = flightPosition(flight, seconds);
    if (flight.to === "learner" && this.aim) {
      const { x, z } = this.aim.point;
      this.target.set(x, hotelPoolBed(x, z) + this.host.player().height + 0.16, z);
    } else if (flight.to !== "learner") this.holdBall(flight.to, this.target);
    this.ball.position.lerpVectors(from, this.target, travel);
    this.ball.position.y += lift;
  }

  private holdBall(by: PoolKid, at = this.ball.position) {
    const { x, z } = POOL_CIRCLE[by];
    at.set(x, handY[by], z);
  }

  private call(flight: Flight, delay: number) {
    const { from, to, mine } = flight;
    if (to === "learner") {
      const p = this.host.player().root.position;
      this.aim = catchPoint(p, Math.floor(Math.random() * 4), this.previousDirection);
      this.previousDirection = this.aim.direction;
      this.directionOnset = null;
      this.directionOrigin = null;
      this.directionPulseUntil = 0;
      this.directionRead = this.catchCalled = false;
    } else this.aim = null;
    const by = from === "learner" ? POOL_KIDS.find((kid) => kid !== to)! : from;
    this.schedule(to === "learner" ? "pl_tuya" : mine ? "pl_mia" : "pl_" + to,
      mine && to !== "learner" ? to : by, delay, flight.seconds - delay);
  }

  private serve(round: PoolRound) {
    const { flight } = round;
    if (flight.from !== "learner") this.holdBall(flight.from, this.origin);
    this.hitAt.set(flight.from, this.time);
    this.call(flight, 0);
  }

  private hit(event: Extract<PoolEvent, { kind: "hit" }>, round: PoolRound) {
    const learner = event.by === "learner";
    this.hitAt.set(event.by, this.time);
    this.origin.copy(this.ball.position);
    this.hitSpray(this.origin);
    const rich = this.rich;
    const pan = rich ? this.target.copy(this.origin).project(this.host.rig.cam).x : 0;
    if (learner) {
      this.firstPass = false;
      this.personalUntil = this.clock + 0.5;
      this.praisePending = true;
      audio.poolPalm(1, pan, rich ? Math.min(2, Math.max(0, round.streak - 1) * 0.5) : 0);
    } else audio.poolPalm(0.53, pan);
    this.pulseUntil = this.clock + 0.3;
    usePool.setState({ streak: round.streak, cue: null, aside: null });
    const by = POOL_KIDS.find((kid) => kid !== event.by && kid !== round.flight.to) ?? "vale";
    this.cues = [];
    this.voices = [];
    this.call(round.flight, round.flight.to === "learner" ? 0 : 0.6);
    if (round.flight.to !== "learner" && !learner && round.streak <= 30) {
      this.schedule("pl_n" + round.streak, by, 0, 0.58, "aside");
    }
    if (event.record) this.schedule("pl_record", by, 1.57, 0.84, "aside");
    const st = useStore.getState();
    if (round.best > poolSave(st.progress).best) st.updateProgress((p) => { p.pool = { ...poolSave(p), best: round.best }; });
  }

  private get rich() { return richFx() && useStore.getState().settings.quality === "high"; }

  private hitSpray(p: THREE.Vector3) {
    if (!reducedMotion()) this.host.splash(p.x, HOTEL_POOL.water + 0.08, p.z, 0, 0, 0.39);
  }

  private fallingBall(t: number) {
    if (!this.aim) return;
    const { x, z } = this.aim.point;
    const y = hotelPoolBed(x, z) + this.host.player().height + 0.16;
    this.ball.position.set(x, THREE.MathUtils.lerp(y, HOTEL_POOL.water + 0.08, t * (0.55 + 0.45 * t)), z);
  }

  private get inRange() {
    const point = this.aim?.point;
    const p = this.host.player().root.position;
    return !!point && Math.hypot(p.x - point.x, p.z - point.z) <= catchReach;
  }

  private get hitLive() { return this.phase === "play" && !!this.round?.canHit && this.inRange; }

  private wade(dt: number, x: number, y: number) {
    const p = this.host.player().root.position;
    const pace = 3.65 * Wading.pace(HOTEL_POOL.water - p.y);
    const scale = pace / Math.max(1, Math.hypot(x, y));
    this.move.lerp(this.ripple.set(x * scale, y * scale), 1 - Math.exp(-dt * 24));
    if (this.move.lengthSq() < 0.0025) this.move.set(0, 0);
    const next = courtPoint(p, this.move.x * dt, this.move.y * dt);
    const distance = Math.hypot(next.x - p.x, next.z - p.z);
    this.speed = distance / dt;
    const dx = next.x - p.x, dz = next.z - p.z;
    const shelf = hotelPoolBed(next.x, next.z);
    p.set(next.x, THREE.MathUtils.lerp(p.y, shelf, 1 - Math.exp(-dt * 12)), next.z);
    this.wadeStep += distance;
    if (this.wadeStep >= 0.60) {
      this.wadeStep -= 0.60;
      audio.poolWater("poolWade", 0.38);
      if (!reducedMotion()) this.host.splash(p.x, HOTEL_POOL.water, p.z, dx / distance, dz / distance, 0.23);
    }
  }

  private closeRound(round: PoolRound, delay = 0) {
    this.phase = "closing";
    round.clearBuffer();
    this.notice = null;
    usePool.setState({ rally: false });
    this.cues = this.cues.filter(({ key }) => key === "pl_record");
    const record = this.cues[0];
    this.sequence([round.best >= 10 ? "pl_end_great" : "pl_end", "pl_otra_q"],
      record ? Math.max(delay, record.at + record.hold - this.clock) : delay);
    useStore.getState().updateProgress((p) => {
      const saved = poolSave(p);
      p.pool = { ...saved, rounds: saved.rounds + 1, best: Math.max(saved.best, round.best) };
    });
  }

  private beginSwing(round: PoolRound) {
    this.placeBall(round.flight, round.phaseTime, this.origin);
    this.swingFrom.copy(this.ball.position);
    this.move.set(0, 0);
    this.speed = 0;
  }

  private palm(out: THREE.Vector3) {
    this.host.player().rightHand.getWorldPosition(out);
    out.y += 0.17;
    return out;
  }

  private play(dt: number, round: PoolRound) {
    const previous = round.flight;
    const event = round.update(dt, this.inRange);
    if (event?.kind === "hit") {
      if (event.by === "learner") this.palm(this.ball.position);
      else if (previous.to !== "learner") this.holdBall(previous.to);
      this.hit(event, round);
    } else if (event?.kind === "swing") this.beginSwing(round);
    else if (event?.kind === "drop") {
      this.fallingBall(1);
      this.dropAt = this.time;
      this.rings.position.copy(this.ball.position);
      this.rings.position.y = HOTEL_POOL.water + 0.018;
      if (!reducedMotion()) this.host.splash(this.ball.position.x, HOTEL_POOL.water, this.ball.position.z, 0, 0, 0.9);
      audio.poolWater("poolBallSplash", 0.9);
      usePool.setState({ streak: 0, cue: null, aside: null, call: null });
      if (round.phase === "ended") this.closeRound(round, 0.98);
      else this.schedule("pl_otra", "vale", 0.88, 0.87);
      this.schedule(event.late ? "pl_casi" : "pl_cayo", "vale", 0, 0.86);
    } else if (event?.kind === "serve") this.serve(round);
    else if (event?.kind === "end") this.closeRound(round);
    else if (round.phase === "fall") {
      this.firstPass = false;
      this.fallingBall(Math.min(1, round.phaseTime / SPLASH_SECONDS));
    }
    if (round.phase === "rally") {
      this.placeBall(round.flight, round.phaseTime, this.origin);
      this.listenForDirection(round);
    }
  }

  private listenForDirection(round: PoolRound) {
    if (!this.aim || round.phaseTime < round.directionCueAt) return;
    const p = this.host.player().root.position;
    if (this.directionOnset === null) {
      this.directionOnset = round.phaseTime;
      round.directionCalls++;
      this.showCall(this.aim.direction, 0.93, true);
    }
    if (this.directionOrigin && !this.directionRead && followedDirection(this.directionOrigin, p, this.aim.direction)) {
      this.directionRead = true;
      round.directions++;
      this.directionPulseUntil = this.clock + DIRECTION_PULSE;
      if (round.directions === 1) usePool.setState({ directionCredit: true });
    }
    if (!this.catchCalled && round.catchCallable(this.inRange)) {
      this.catchCalled = true;
      this.notice = null;
      this.showCall("catch", 0.68);
    }
  }

  private updateRing() {
    const uniforms = this.rings.material.uniforms;
    const round = this.round;
    const aim = this.aim;
    const aiming = this.phase === "play" && round?.phase === "rally" && aim && this.directionOnset !== null;
    const sinceDrop = this.time - this.dropAt;
    this.rings.visible = !!aiming || sinceDrop < 1.2;
    if (aiming && round && aim) {
      const { x, z } = aim.point;
      this.rings.position.set(x, HOTEL_POOL.water + 0.018, z);
      uniforms.aim.value = 1;
      const motion = !reducedMotion();
      const credit = Math.max(0, this.directionPulseUntil - this.clock) / DIRECTION_PULSE;
      uniforms.ready.value = this.hitLive ? 1 : 0;
      uniforms.credit.value = motion ? credit : credit > 0 ? 0.7 : 0;
      const onset = this.directionOnset!;
      uniforms.spread.value = motion ? 1 - THREE.MathUtils.clamp((round.phaseTime - onset) / (round.window.start - onset), 0, 1) : 0.45;
      uniforms.strength.value = this.inRange || credit > 0 ? 1 : 0.84;
      uniforms.shadow.value = this.rich ? 0.4 : 0;
      uniforms.shadeAt.value.set(this.ball.position.x - x, this.ball.position.z - z);
    } else if (this.rings.visible) {
      const t = sinceDrop / 1.2;
      uniforms.aim.value = 0;
      uniforms.spread.value = reducedMotion() ? 0.3 : 1 - (1 - t) ** 2;
      uniforms.strength.value = 0.95 * (1 - t) ** 1.4;
      if (!reducedMotion() && round?.phase !== "rally") {
        this.ball.position.y = HOTEL_POOL.water + 0.08 + 0.14 * Math.sin(sinceDrop * 11) * Math.exp(-sinceDrop * 3.8);
      }
    }
  }

  private showResult(round: PoolRound) {
    const kept = Array.from(this.kept.values(), ({ sentence }) => sentence);
    keepPhrases(POOL_SITUATION, kept);
    this.phase = "result";
    this.clearCues();
    usePool.setState({
      result: { best: round.best, learnerHits: round.learnerHits, directions: round.directions, directionCalls: round.directionCalls, drops: round.drops, cards: kept.length, review: this.review?.finish() },
      help: null,
    });
  }

  update({ dt, time, x, y, blocked }: ModeFrame) {
    this.time = time;
    if (this.phase === "entering") return;
    this.acting?.pause(blocked || !!globalThis.document?.hidden);
    this.frameCamera();
    if (!blocked) {
      this.clock += dt;
      if (this.phase === "opening") {
        if (this.clock >= this.nextPhaseAt) {
          if (this.taught) useStore.getState().updateProgress((p) => { p.pool = { ...poolSave(p), rulesHeard: true }; });
          const st = useStore.getState();
          this.round = new PoolRound(isPhoneDevice() || st.hud.showTouch, poolSave(st.progress).best);
          this.phase = "play";
          usePool.setState({ rally: true });
          this.acting?.listen(undefined, false);
          this.serve(this.round);
          this.placeBall(this.round.flight, 0, this.origin);
        } else this.holdBall("vale");
      } else if (this.phase === "play" && this.round) {
        if (this.aim && !this.directionOrigin && this.round.phaseTime + dt >= this.round.directionCueAt - DIRECTION_LOOKBACK) {
          const { x: px, z: pz } = this.host.player().root.position;
          this.directionOrigin = { x: px, z: pz };
        }
        if (dt > 0 && !this.round.awaitingContact) this.wade(dt, x, y);
        this.play(dt, this.round);
      }
      else if (this.phase === "closing" && this.round && this.clock >= this.nextPhaseAt) this.showResult(this.round);
      this.tickCues();
      this.updateHelp();
      if (!reducedMotion()) {
        const spin = this.round?.phase === "reset" ? 0.22 : 1;
        this.ball.rotation.x += dt * spin * 1.25;
        this.ball.rotation.y += dt * spin * 1.8;
      }
    }
    this.updateRing();
    this.ball.visible = this.phase === "opening" || this.phase === "play" || (this.phase === "closing" && this.rings.visible);
    const player = this.host.player();
    const p = player.root.position;
    const centerHeading = Math.atan2(POOL_CENTER.x - p.x, POOL_CENTER.z - p.z);
    const heading = this.pose(player, "learner", centerHeading, dt);
    this.host.updatePose(dt, heading);
    if (this.round?.phase === "contact") {
      this.ball.position.lerpVectors(this.swingFrom, this.palm(this.target),
        THREE.MathUtils.smoothstep(this.round.contactTime, 0, CONTACT_SECONDS));
    }
  }

  private updateHelp() {
    const visible = this.phase === "opening" || this.phase === "play";
    const canHit = this.hitLive;
    const help = visible && this.helpLevel === 0 && this.firstPass ? (this.phase === "opening" ? "long" : "first-pass")
      : visible && this.helpLevel === 1 && (this.round?.elapsed ?? 0) < 5 ? "short" : null;
    const notice = visible && this.clock < this.noticeUntil ? this.notice : null;
    const current = usePool.getState();
    const pulse = this.clock < this.pulseUntil, personal = this.clock < this.personalUntil;
    if (canHit !== current.canHit || help !== current.help || notice !== current.notice || pulse !== current.pulse || personal !== current.personal) {
      usePool.setState({ canHit, help, notice, pulse, personal });
    }
  }

  get padAction() { return this.active && this.phase !== "result"; }
  get padPhase() { return this.phase ?? undefined; }

  padBack() { this.host.exitMode(); return true; }

  blur() { this.round?.clearBuffer(); }

  padTick(_input: unknown, pressed: number) {
    if (this.phase === "play" && (pressed & PadButton.A)) {
      this.input({ kind: "jump" });
      return "jump" as const;
    }
  }

  input(input: ModeInput) {
    if (input.kind === "key") {
      if (input.key === "escape" && !input.repeat) { this.host.exitMode(); return true; }
      if (moveKeys.has(input.key)) {
        this.movementKeys = input.keys;
        input.keys.add(input.key);
        return true;
      }
      if (input.key !== " ") return false;
      if (this.phase === "result") return false;
      if (input.repeat) return true;
    } else if (input.kind !== "jump") return true;
    const round = this.round;
    if (this.phase !== "play" || !round) return true;
    const result = round.press(this.inRange);
    if (result.kind === "swing") this.beginSwing(round);
    if (result.kind === "buffered" && round.awaitingContact) {
      // The learner committed to a reachable return. Hold the stance through the last fraction of a second.
      this.move.set(0, 0);
      this.speed = 0;
    }
    if ((result.kind === "wrong" || result.kind === "outside") && this.clock >= this.noticeUntil) {
      if (result.kind === "outside") this.showCall("no", 0.58);
      this.notice = result.kind === "wrong" ? "wrong" : null;
      this.noticeUntil = this.clock + 0.8;
    }
    if (result.kind === "early") {
      this.notice = "timing";
      this.noticeUntil = this.clock + 0.65;
    }
    this.updateHelp();
    this.updateRing();
    return true;
  }

  action(name: string) { if (this.phase === "result" && name === "again") this.opening(); }

  tick(dt: number, outdoors: boolean) {
    if (this.active) return;
    this.ball.visible = outdoors;
    this.time = this.host.time();
    if (!outdoors) return;
    this.idleTime += dt;
    if (this.idleTime >= this.idle.seconds) {
      this.hitAt.set(this.idle.to, this.time);
      this.idle = nextFlight(this.idle.to, this.idleRandom, false);
      const p = this.host.player().root.position;
      if (Math.hypot(p.x - POOL_CENTER.x, p.z - POOL_CENTER.z) < 12) this.hitSpray(this.ball.position);
      this.idleTime = 0;
    }
    if (this.idle.from !== "learner") this.holdBall(this.idle.from, this.origin);
    this.placeBall(this.idle, this.idleTime, this.origin);
    if (!reducedMotion()) this.ball.rotation.set(this.time * 0.85, this.time * 1.3, 0.35);
  }

  poseKid(ch: GameCharacter, id: string, dt: number, talking: boolean) {
    if (!POOL_KIDS.includes(id as PoolKid)) return false;
    const kid = id as PoolKid;
    const { x, z } = POOL_CIRCLE[kid];
    ch.root.position.y = hotelPoolKidY(kid);
    ch.wading = true;
    if (talking && kid === "vale") { ch.poolPose = undefined; return false; }
    const heading = Math.atan2(POOL_CENTER.x - x, POOL_CENTER.z - z);
    this.pose(ch, kid, heading, dt);
    return true;
  }

  private pose(ch: GameCharacter, who: Receiver, heading: number, dt: number) {
    const flight = this.round?.phase === "rally" ? this.round.flight : !this.active && this.ball.visible ? this.idle : null;
    const t = this.round?.phaseTime ?? this.idleTime;
    const ease = THREE.MathUtils.smoothstep;
    const reach = flight?.to === who ? 0.58 * ease(t, flight.seconds - 0.8, flight.seconds) : 0;
    const ago = this.time - (this.hitAt.get(who) ?? -Infinity);
    const hit = 1 - ease(ago, 0.18, 0.59);
    const p = ch.root.position, b = this.ball.position;
    const facing = this.ball.visible && Math.hypot(b.x - p.x, b.z - p.z) > 0.12 ? Math.atan2(b.x - p.x, b.z - p.z) : heading;
    const delta = facing - ch.root.rotation.y;
    ch.root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * Math.min(1, dt * 6);
    ch.watch = this.ball.visible ? b : null;
    ch.steady = true;
    ch.attentive = true;
    ch.wading = true;
    const moving = who === "learner" && this.phase === "play" && this.speed > 0.12;
    ch.moveSpeed = moving ? this.speed : 0;
    const pose = ch.poolPose ??= { paddle: 0, reach: 0, surprise: 0, laugh: 0 };
    pose.paddle = reducedMotion() ? 0 : Math.sin(this.time * (moving ? 7.5 : 2.25) + paddlePhase[who]);
    const contact = who === "learner" && this.round?.phase === "contact";
    pose.reach = contact ? 1 : Math.max(who === "learner" && !this.inRange ? 0 : reach, hit);
    const after = this.time - this.dropAt - paddlePhase[who] * 0.027;
    const reaction = ease(after, 0, 0.16) * (1 - ease(after, 0.66, 1.15));
    pose.surprise = who === "learner" || who === "diego" ? reaction : 0;
    pose.laugh = who === "vale" || who === "santi" ? reaction : 0;
    ch.setAnim(moving ? "walk" : "idle");
    return ch.root.rotation.y;
  }

  debug() {
    const round = this.round;
    return { phase: this.phase, receiver: round?.flight.to, canHit: round?.canHit ?? false,
      flightPhase: round?.phase, hits: round?.learnerHits ?? 0, drops: round?.drops ?? 0, streak: round?.streak ?? 0,
      directions: round?.directions ?? 0, directionCalls: round?.directionCalls ?? 0, direction: this.aim?.direction,
      target: this.aim?.point, inRange: this.inRange, contactTime: round?.contactTime, phaseTime: round?.phaseTime,
      height: round?.flight.height, seconds: round?.flight.seconds, opensAt: round?.window.start,
      bufferOpensAt: round?.bufferOpensAt, directionAt: round?.directionCueAt, directionOnset: this.directionOnset };

  }

  exit(immediate: boolean) {
    if (!this.phase) return;
    const placed = this.phase !== "entering";
    this.phase = null;
    this.round?.clearBuffer();
    this.round = null;
    this.aim = null;
    this.directionOrigin = null;
    if (this.movementKeys) for (const key of moveKeys) this.movementKeys.delete(key);
    this.movementKeys = null;
    this.ball.visible = false;
    this.review = null;
    this.notice = null;
    this.clearCues();
    this.hitAt.clear();
    this.rings.visible = false;
    this.dropAt = -Infinity;
    resetPoolUi();
    if (placed) {
      const player = this.host.player();
      if (this.learnerPose) Object.assign(player, this.learnerPose);
      this.learnerPose = undefined;
      player.setBackpack?.(true);
      this.host.rig.stage = null;
      this.host.rig.mode = "follow";
      if (!immediate) this.host.place(POOL_ENTRY.x, POOL_ENTRY.z, POOL_ENTRY.rot);
    }
    this.host.left(this.id);
  }

  dispose() {
    this.exit(true);
    this.ball.removeFromParent();
    this.ball.geometry.dispose();
    this.ball.material.dispose();
    this.rings.removeFromParent();
    this.rings.geometry.dispose();
    this.rings.material.dispose();
  }
}
