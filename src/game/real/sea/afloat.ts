// A boat's weight on the water: the sea lifts her at the bow, at the stern and on both sides, she follows late and softly, rolls
// on a little when the wave has gone, gets her bow up when the motor pushes and dips it when it stops, leans into a bend. No two of them alike: each
// has a pace of her own (`seed`). shore.ts asks for it wherever a boat of the bay is drawn.
export interface Water { at(x: number, z: number): { y: number } }
const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));
export class Afloat {
  /** how high the water carries her, bow down (radians), left side up (radians) */ y = 0; pitch = 0; roll = 0;
  private v = { y: 0, p: 0, r: 0 }; private last = -1; private speed = 0; private push = 0;
  constructor(private seed: number, private heavy: boolean) {}
  /** `now`: seconds; `level`: the sea's height without waves; `water`: its waves, where they are known (near the learner); `game`: how the game leans her (bow, side) */
  step(now: number, x: number, z: number, heading: number, speed: number, half: number, wide: number, level: number, water: Water | null, game: { x: number; z: number }) {
    let dt = this.last < 0 ? 0 : now - this.last; const first = this.last < 0 || dt > 1.5 || dt < 0; this.last = now; if (first) dt = 0; if (!first && dt === 0) return;
    const s = this.seed, f = Math.sin(heading), c = Math.cos(heading), v = this.v; let h = level, p = 0, r = 0;
    if (water) { const a = half * 0.62, b = wide * 0.8, bow = water.at(x + f * a, z + c * a).y, stern = water.at(x - f * a, z - c * a).y, left = water.at(x + c * b, z - f * b).y, right = water.at(x - c * b, z + f * b).y; h = (bow + stern + left + right) / 4; p = -Math.atan2(bow - stern, 2 * a) * 0.85; r = Math.atan2(left - right, 2 * b) * 0.7; }
    else { h += 0.03 * Math.sin(now * 0.93 + s) + 0.018 * Math.sin(now * 1.71 + s * 2.3); p = 0.02 * Math.sin(now * 0.81 + s * 1.7); }
    // (small waves that knock at her side, and whoever moves about in her)
    const w = this.heavy ? 0.8 : 1; r += w * (0.022 * Math.sin(now * (1.13 + 0.17 * Math.sin(s * 5)) + s * 3.1) + 0.012 * Math.sin(now * 2.07 + s * 1.3)); p += w * 0.010 * Math.sin(now * (1.37 + 0.12 * Math.sin(s * 9)) + s * 4.7);
    if (dt > 0) { this.push += (clamp((speed - this.speed) / dt, 7) - this.push) * (1 - Math.exp(-dt * 6)); } this.speed = speed; const go = Math.min(1, Math.abs(speed) / 2); p += game.x * 0.85 * go - this.push * 0.014; r += game.z * 0.8 * go;
    if (first) { this.y = h; this.pitch = p; this.roll = r; v.y = v.p = v.r = 0; return; }
    const ky = this.heavy ? 34 : 46, kp = this.heavy ? 26 : 34, kr = this.heavy ? 22 : 30, n = Math.max(1, Math.ceil(dt / 0.016)), d = dt / n; for (let i = 0; i < n; i++) { v.y += ((h - this.y) * ky - v.y * 5.2) * d; this.y += v.y * d; v.p += ((p - this.pitch) * kp - v.p * 4) * d; this.pitch += v.p * d; v.r += ((r - this.roll) * kr - v.r * 2.5) * d; this.roll += v.r * d; }
    this.pitch = clamp(this.pitch, 0.3); this.roll = clamp(this.roll, 0.42);
  }
}
