// The wave's own voice for the realistic surf lesson: the deep roll of the white water, the hiss of its foam, and the
// thump of the lip as it lands. Made here from noise; it goes where the game's surf sounds go (so its switch, its
// volume and the hush while somebody speaks hold for it too).
import { audio } from "../../audio";

export class WaveSound {
  private ctx: AudioContext | null = null; private low: GainNode | null = null; private high: GainNode | null = null; private pan: StereoPannerNode | null = null; private noise: AudioBuffer | null = null; private src: AudioBufferSourceNode[] = []; private next = 0; private out: AudioNode | null = null;
  /** `near`: 0 (nothing to hear) to 1 (right beside it); `white`: how much of it is broken; `side`: -1 left to 1 right */
  update(dt: number, near: number, white: number, side: number) {
    const P = audio.surfPlace(); if (!P) { this.stop(); return; } if (P.ctx !== this.ctx || P.out !== this.out) { this.stop(); this.build(P.ctx, P.out); }
    const t = P.ctx.currentTime, k = near * near, slow = 0.86 + 0.14 * Math.sin(t * 0.9) + 0.08 * Math.sin(t * 2.3 + 1); this.low!.gain.setTargetAtTime(P.level * 0.34 * k * (0.35 + 0.65 * white) * slow, t, 0.12); this.high!.gain.setTargetAtTime(P.level * 0.05 * k * (0.25 + 0.75 * white) * (1.9 - slow), t, 0.1); this.pan?.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, side * 0.6)), t, 0.2);
    this.next -= dt; if (this.next < 0 && white > 0.4 && near > 0.45) { this.next = 0.5 + Math.random() * 0.9; this.thump(P.ctx, P.level * 0.32 * k * (0.5 + 0.5 * Math.random())); }
  }
  private build(c: AudioContext, out: AudioNode) {
    this.ctx = c; this.out = out; if (!this.noise || this.noise.sampleRate !== c.sampleRate) { const n = c.sampleRate * 5, b = (this.noise = c.createBuffer(2, n, c.sampleRate)); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let a0 = 0, a1 = 0, a2 = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a0 = 0.99765 * a0 + w * 0.099; a1 = 0.963 * a1 + w * 0.2965; a2 = 0.57 * a2 + w * 1.0526; d[i] = (a0 + a1 + a2 + w * 0.1848) * 0.16; } for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[n - 4000 + i] * (1 - f); } } }
    const loop = (rate: number, at: number) => { const s = c.createBufferSource(); s.buffer = this.noise; s.loop = true; s.loopEnd = 5 - 4000 / c.sampleRate; s.playbackRate.value = rate; s.start(0, at); this.src.push(s); return s; }, filt = (type: BiquadFilterType, f: number, q = 0.7) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
    this.pan = typeof c.createStereoPanner === "function" ? c.createStereoPanner() : null; const to: AudioNode = this.pan ?? out; this.pan?.connect(out); this.low = c.createGain(); this.high = c.createGain(); this.low.gain.value = this.high.gain.value = 0;
    loop(0.62, 0.3).connect(filt("lowpass", 420)).connect(this.low).connect(to); loop(1.1, 2.1).connect(filt("bandpass", 3100, 0.5)).connect(this.high).connect(to);
  }
  private thump(c: AudioContext, level: number) {
    if (!this.pan && !this.out) return; const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.noise; s.playbackRate.value = 0.5; f.type = "lowpass"; f.frequency.setValueAtTime(320, t); f.frequency.exponentialRampToValueAtTime(90, t + 0.5); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, level), t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.7); s.connect(f).connect(g).connect(this.pan ?? this.out!); s.onended = () => { s.disconnect(); f.disconnect(); g.disconnect(); }; s.start(t, Math.random() * 4, 0.8);
  }
  stop() { for (const s of this.src) { try { s.stop(); } catch { /* (its place has closed) */ } s.disconnect(); } this.src = []; this.low?.disconnect(); this.high?.disconnect(); this.pan?.disconnect(); this.low = this.high = this.pan = null; this.ctx = null; this.out = null; }
}
