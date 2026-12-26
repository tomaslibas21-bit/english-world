// Four cylinders, four strokes, two blades. A little imbalance gives a beat once a turn under the stronger pair of pulses.
import type * as THREE from "three";
import { audio } from "../../audio";

function motor(ctx: AudioContext, bus: AudioNode) {
  const prop = ctx.createOscillator(), gain = ctx.createGain(), pan = ctx.createStereoPanner?.();
  const harmonics = [0, 0.21, 1, 0.14, 0.56, 0.12, 0.32, 0.055, 0.19, 0.03, 0.12, 0.03, 0.075, 0, 0.043];
  prop.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(harmonics.length), Float32Array.from(harmonics)));
  prop.frequency.value = 38;
  // Slow variation of the throttle, even when pictures come far apart.
  const drift = ctx.createOscillator(), amount = ctx.createGain();
  drift.frequency.value = 0.68; amount.gain.value = 0.21;
  drift.connect(amount).connect(prop.frequency);
  gain.gain.value = 0;
  prop.connect(gain);
  if (pan) gain.connect(pan).connect(bus);
  else gain.connect(bus);
  drift.start(); prop.start();
  return { ctx, prop, pan, gain, stop() {
    const t = ctx.currentTime;
    gain.gain.setTargetAtTime(0, t, 0.028);
    prop.onended = () => { prop.disconnect(); drift.disconnect(); amount.disconnect(); gain.disconnect(); pan?.disconnect(); };
    prop.stop(t + 0.2); drift.stop(t + 0.2);
  } };
}

export class Drone {
  private sound?: ReturnType<typeof motor>;
  private quiet?: ReturnType<typeof setTimeout>;

  pass(at: THREE.Vector3, cam: THREE.PerspectiveCamera, level: number) {
    const d = Math.max(1, at.distanceTo(cam.position)), place = level && d < 145 ? audio.lookPlace() : null;
    if (this.sound && place?.ctx !== this.sound.ctx) this.stop();
    if (!place) return;
    // The highway, open sea and cinema can take over without drawing another town frame.
    clearTimeout(this.quiet);
    this.quiet = setTimeout(() => this.stop(), 1500);
    const { prop, pan, gain } = this.sound ??= motor(place.ctx, place.world);
    const t = place.ctx.currentTime, right = cam.matrixWorld.elements, dx = at.x - cam.position.x, dz = at.z - cam.position.z;
    // At 8.9 m/s the change of pitch is just audible. Let it pass from ear to ear with the turn of the head.
    const loud = Math.min(1, 22 / d) * Math.min(1, (145 - d) / 57);
    gain.gain.setTargetAtTime(0.038 * loud * level * place.level * (audio.playingBed ? 0.3 : place.radio ? 0.5 : 1), t, 0.14);
    pan?.pan.setTargetAtTime(0.77 * (dx * right[0] + dz * right[2]) / d, t, 0.12);
    prop.frequency.setTargetAtTime(38 / (1 + 8.9 / 343 * dx / d), t, 0.12);
  }

  stop() { clearTimeout(this.quiet); this.sound?.stop(); this.sound = undefined; }
}
