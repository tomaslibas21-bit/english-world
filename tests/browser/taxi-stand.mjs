import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const taxiStandStart = { zone: "town", x: 121, z: -2.4, rot: Math.PI };

export function atTaxiStand(routeId) {
  const game = window.__ew.game, mode = game.modes.get("taxi");
  const stand = game.town.parkedCars.taxi;
  const spot = routeId ? mode.route?.start : mode.car.home;
  if (!spot) return false;
  const { m, mesh } = mode.car;
  const sameHeading = Math.cos(m.heading - spot.rot) > 0.999;
  return mesh === stand?.root && stand.instance?.parent === mesh && mesh.parent === game.rides.group
    && Math.hypot(m.x - spot.x, m.z - spot.z) < 0.01 && sameHeading
    && Math.hypot(mesh.position.x - spot.x, mesh.position.z - spot.z) < 0.01
    && (routeId ? game.rides.riding === mode.car && mode.route.id === routeId : !game.rides.riding);
}

export function taxiSightlines() {
  const { rig } = window.__ew.game;
  const shot = rig.taxiShot;
  if (!shot) return { active: false };
  return {
    active: true, rays: rig.taxiSnapRays,
    points: rig.taxiSightPoints(shot.subject).map((point) => ({
      clear: shot.clear(rig.cam.position, point),
      visible: point.clone().project(rig.cam).toArray().every((n) => Math.abs(n) < 1),
    })),
  };
}

export function checkSightlines(view, moment) {
  assert(view.active && view.rays >= 4 && view.rays <= 20 && view.rays % 4 === 0,
    `${moment} uses a taxi shot selected with at most 20 rays: ${JSON.stringify(view)}`);
  assert.equal(view.points.length, 4);
  assert(view.points.every(({ clear, visible }) => clear && visible),
    `${moment}: roof, rear corners and road are visible: ${JSON.stringify(view)}`);
}

export const evidence = process.env.WORLD_TAXI_EVIDENCE || process.env.B22_OUT || process.env.WORLD_SHOTS;
export const audible = process.env.WORLD_TAXI_MUTE !== "1";

export function installTaxiEvidence(recordAudio) {
  const now = performance.now.bind(performance);
  const events = [];
  const log = (event, value) => events.push({ event, value, simMs: performance.now(), wallMs: now() });
  let peakCalls = 0;
  window.__taxiEvidence = { log, now, result: () => ({ events, peakCalls }) };
  for (const type of ["pointerdown", "pointerup", "keydown", "keyup"]) {
    window.addEventListener(type, (event) => {
      const target = event.target.closest?.("[data-line],.joy,.brake-btn,.game-exit,.taxi-action");
      log(type, event.key ?? { x: event.clientX, y: event.clientY, control: target?.dataset.line || target?.className });
    }, true);
  }
  let lastDrive = "", lastVoice;
  window.__taxiEvidence.frame = () => {
    const game = window.__ew?.game, mode = game?.modes.get("taxi");
    if (mode?.run && mode.run.phase !== "result") {
      peakCalls = Math.max(peakCalls, game.renderer.info.render.calls);
    }
    const voice = mode?.run && window.__ew.voice();
    if (voice && voice !== lastVoice) {
      lastVoice = voice;
      log("voice", { state: voice, cue: document.querySelector(".taxi-cue [data-line]")?.dataset.line });
    }
    const input = game?.modes.engaged && window.__taxiInput;
    if (input && input !== lastDrive) {
      lastDrive = input;
      log("steering", input);
    }
  };
  window.__taxiEvidence.observe = () => {
    const { audio, game } = window.__ew;
    const joystick = game.setJoystick.bind(game);
    game.setJoystick = (x, y) => {
      window.__taxiInput = [Number(x.toFixed(2)), Number(y.toFixed(2))].join(",");
      return joystick(x, y);
    };
    const sfx = audio.sfx.bind(audio);
    audio.sfx = (name, ...args) => {
      if (game.modes.owns("taxi")) log("sfx", name);
      return sfx(name, ...args);
    };
    let line;
    new MutationObserver(() => {
      const key = document.querySelector(".taxi-cue [data-line]")?.dataset.line;
      if (key && line !== key) log("cue", key);
      line = key;
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-line"] });
  };

  if (!recordAudio || !window.MediaRecorder) return;
  let capture, mix, recorder, failed;
  const chunks = [];
  const connect = AudioNode.prototype.connect;
  const start = (context) => {
    capture = context;
    mix = capture.createMediaStreamDestination();
    recorder = new MediaRecorder(mix.stream, { mimeType: "audio/webm" });
    recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
    recorder.start(1000);
    log("audio-start");
  };
  // Tap the game's existing Web Audio output, including decoded speech and synthesized effects.
  AudioNode.prototype.connect = function (destination, ...args) {
    const result = connect.call(this, destination, ...args);
    if (!failed && destination === this.context.destination && (!capture || this.context === capture)) {
      try {
        if (!capture) start(this.context);
        connect.call(this, mix, args[0] ?? 0);
      } catch (error) {
        failed = String(error);
        log("audio-capture-error", failed);
      }
    }
    return result;
  };

  // Some voice recordings use the shared HTML audio player. Mix its captured track when it starts.
  const streams = new WeakMap();
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...args) {
    if (this instanceof HTMLAudioElement && this.captureStream && !streams.has(this)) {
      const element = this;
      this.addEventListener("playing", () => {
        try {
          const stream = streams.get(element) ?? element.captureStream();
          streams.set(element, stream);
          const add = (track) => {
            if (track.kind !== "audio") return;
            if (!capture) start(window.__ew.audio.context());
            const source = capture.createMediaStreamSource(new MediaStream([track]));
            source.connect(mix);
            track.addEventListener("ended", () => source.disconnect(), { once: true });
          };
          stream.getAudioTracks().forEach(add);
          stream.addEventListener("addtrack", ({ track }) => add(track));
        } catch (error) {
          log("audio-media-error", String(error));
        }
      }, { once: true });
    }
    return play.apply(this, args);
  };
  window.__taxiEvidence.audio = async () => {
    if (!recorder || recorder.state === "inactive") return null;
    await new Promise((resolve) => {
      recorder.addEventListener("stop", resolve, { once: true });
      recorder.stop();
    });
    const blob = new Blob(chunks, { type: "audio/webm" });
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result.split(",")[1]);
      reader.readAsDataURL(blob);
    });
  };
}

export async function saveTaxiEvidence(page, label, timing) {
  const result = await page.evaluate(() => window.__taxiEvidence.result());
  console.log("taxi metrics", label, JSON.stringify({ ...timing, peakCalls: result.peakCalls }));
  if (!evidence) return;
  await mkdir(evidence, { recursive: true });
  const audio = await page.evaluate(() => window.__taxiEvidence.audio?.());
  if (audio) await writeFile(join(evidence, `${label}-audio.webm`), Buffer.from(audio, "base64"));
  await writeFile(join(evidence, `${label}-timeline.json`), JSON.stringify({ ...timing, ...result }, null, 2));
}

export async function checkTaxiFraming(page, moment) {
  const view = await page.evaluate(() => {
    const { rig } = window.__ew.game;
    const { position, heading, width, length, height } = rig.taxiShot.subject;
    const yaw = heading(), fx = Math.sin(yaw), fz = Math.cos(yaw);
    const x = [], y = [];
    rig.cam.updateMatrixWorld();
    for (const along of [-length / 2, length / 2]) for (const side of [-width / 2, width / 2]) {
      for (const up of [0, height]) {
        const point = position.clone().set(position.x + along * fx + side * fz, position.y + up,
          position.z + along * fz - side * fx).project(rig.cam);
        x.push(point.x);
        y.push((1 - point.y) * innerHeight / 2);
      }
    }
    const road = rig.taxiSightPoints(rig.taxiShot.subject)[3].project(rig.cam);
    const row = document.querySelector(".joy")?.getBoundingClientRect().top;
    return { fraction: (Math.max(...x) - Math.min(...x)) / 2,
      clearance: row == null ? null : row - Math.max(...y),
      road: Math.max(Math.abs(road.x), Math.abs(road.y)), portrait: innerWidth < innerHeight };
  });
  const [min, max] = view.portrait ? [0.23, 0.27] : [0.11, 0.14];
  assert(view.fraction >= min && view.fraction <= max && (view.clearance == null || view.clearance >= 15.5) && view.road < 1,
    `${moment}: ${JSON.stringify(view)}`);
}

export async function bankRetry(page, step, label, verifySnap) {
  const folder = evidence && join(evidence, `${label}-bank-60fps`);
  if (folder) await mkdir(folder, { recursive: true });
  const record = async (frame) => {
    if (folder) await page.screenshot({ path: join(folder, `${String(frame).padStart(3, "0")}.jpg`), type: "jpeg", scale: "css" });
  };
  const sample = () => page.evaluate(() => {
    const { game, store } = window.__ew;
    return { fade: store.getState().hud.fade, driving: game.modes.get("taxi").run?.phase === "drive", blocked: game.transitioning };
  });
  for (let i = 0; i < 200 && !(await sample()).blocked; i++) {
    await step(3);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  let previous = await sample();
  assert(previous.blocked && !previous.driving, "bank retry starts fading before the swap");
  let swapped = false;
  await record(0);
  for (let frame = 1; frame <= 28; frame++) {
    await step(1, false, 1000 / 60);
    const state = await sample();
    await record(frame);
    if (state.driving && !previous.driving) {
      assert(previous.fade >= 0.85 && state.fade === 1, "bank retry swaps behind full opacity");
      await page.evaluate((frame) => window.__taxiEvidence.log("bank-swap", { frame, before: frame - 1 }), frame);
      swapped = true;
    }
    if (swapped && state.driving && !state.blocked) {
      await checkTaxiFraming(page, "bank retry");
      await verifySnap();
      await page.evaluate((frame) => {
        window.__ew.game.setJoystick(0.26, 1);
        window.__taxiEvidence.log("bank-first-steer", { frame, x: 0.26, y: 1 });
      }, frame + 1);
      await step(1, false, 1000 / 60);
      await record(frame + 1);
      await page.evaluate(() => window.__ew.game.setJoystick(0, 0));
      return;
    }
    previous = state;
  }
  assert.fail("bank retry returns steering within the 60 fps insert");
}
