// The mixing desk: a fixed number of channels (each a volume, a filter that takes the brightness off what is far away or behind a
// house, and a place between the left ear and the right one) through which every sound of the look goes. Nothing is built for a
// step or a bird but the player of its ready sound. Loudness is given in dB: 0 means as loud as the voices' own level is measured (UNIT, dsp.ts).
import { bits } from "../turns";
import type { Store } from "./store";

/** Three ways out: what the learner does, the street (heard through walls while one is indoors), and the room one is in. */
export type Way = "me" | "street" | "room";
export interface Shot { /** maximum peak of a single take, in dBFS */ peak?: number; way?: Way; /** where it is; without: at the learner */ at?: { x: number; z: number }; /** full strength up to so many metres, then weaker */ near?: number; /** not heard any more from here on (m) */ far?: number; /** in so many seconds */ in?: number; /** faster and higher (1 = as made) */ rate?: number; /** no brighter than this (Hz) */ dull?: number; /** -1 left to 1 right, for what has no place */ side?: number; /** which one of its takes */ take?: number; /** a loop: from which second on */ start?: number; /** 0 to 1: what goes on when there are too many at once */ rank?: number }
interface Channel { g: GainNode; f: BiquadFilterNode; p: StereoPannerNode | null; end: AudioNode; way: Way | null; src: AudioBufferSourceNode | null; until: number; rank: number; key: string | null; quiet: number; level: number; from: number }
const lin = (d: number) => 10 ** (d / 20), mix = (a: number, b: number, k: number) => a + (b - a) * k;

export class Desk {
  /** the learner's ears: where, and the way to their right */ readonly ear = { x: 0, z: 0, rx: 1, rz: 0 }; /** where the street is heard from: the same out of doors, the door's step when one is in a room */ readonly step = { x: 0, z: 0, rx: 1, rz: 0 }; private all: Channel[] = []; private ways: Record<Way, GainNode>; private wall: BiquadFilterNode; private hall: ConvolverNode; private send: GainNode; private master: GainNode; private loops = new Map<string, Channel>(); /** what stands between: 0 (free) to 1 (behind a house) */ hidden: (x: number, z: number) => number = () => 0; private r: () => number; private indoors = 0;
  constructor(readonly ctx: BaseAudioContext, readonly out: AudioNode, readonly store: Store, readonly most: number, rand: () => number = Math.random) {
    const c = ctx; this.r = rand; this.master = c.createGain(); this.master.connect(out); this.ways = { me: c.createGain(), street: c.createGain(), room: c.createGain() }; this.wall = c.createBiquadFilter(); this.wall.type = "lowpass"; this.wall.frequency.value = 18000; this.wall.Q.value = 0.4;
    this.ways.me.connect(this.master); this.ways.room.connect(this.master); this.ways.street.connect(this.wall); this.wall.connect(this.master); this.hall = c.createConvolver(); this.hall.normalize = false; this.send = c.createGain(); this.send.gain.value = 0; this.send.connect(this.hall); this.hall.connect(this.master); this.master.gain.value = 0;
  }
  private channel(): Channel { const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter(), p = typeof c.createStereoPanner === "function" ? c.createStereoPanner() : null; f.type = "lowpass"; f.Q.value = 0.3; g.connect(f); if (p) f.connect(p); const q: Channel = { g, f, p, end: p ?? f, way: null, src: null, until: 0, rank: 0, key: null, quiet: 0, level: 0, from: 0 }; this.all.push(q); return q; }
  /** how loud everything is (the game's own volume; 0: not at all) */
  volume(v: number, seconds = 0.3) { this.master.gain.setTargetAtTime(v, this.ctx.currentTime, seconds / 3); }
  /** Into a room or out of it: its echo (`tail` seconds long, `wet` 0 to 1), and how much of the street comes in. */
  room(tail: number, wet: number, open: number) {
    const t = this.ctx.currentTime; this.indoors = tail > 0 ? 1 : 0; const k = (this.hears = Math.round(tail * 10)); /* (worked out beside the pictures: it is there before the first step has died away) */ if (tail > 0) void bits(this.echo(k, tail)).then((b) => { if (this.hears === k) this.hall.buffer = b; }); this.send.gain.setTargetAtTime(tail > 0 ? wet : 0, t, 0.1); this.ways.me.disconnect(); this.ways.room.disconnect(); for (const w of [this.ways.me, this.ways.room]) { w.connect(this.master); if (tail > 0) w.connect(this.send); } this.door(open, 0.5);
  }
  /** 1: one stands in the street, 0: behind a shut door */
  door(open: number, seconds = 0.35) { const t = this.ctx.currentTime; this.ways.street.gain.setTargetAtTime(mix(0.10, 1, open ** 1.5), t, seconds); this.wall.frequency.setTargetAtTime(260 * (18000 / 260) ** open, t, seconds); }
  private made = new Map<number, AudioBuffer>(); private hears = 0;
  /** What a room answers: a few early walls, then a tail that gets duller as it dies. */
  private *echo(k: number, tail: number): Generator<void, AudioBuffer> {
    let b = this.made.get(k); if (b) return b; const rate = this.ctx.sampleRate, n = Math.ceil(tail * rate); b = this.ctx.createBuffer(2, n, rate); let s = 4711 + k; const r = () => { s = (s * 16807) % 2147483647; return (s / 2147483647) * 2 - 1; };
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0; const first = 0.004 + tail * 0.008; for (let i = Math.round(first * rate); i < n; i++) { if (i % 1500 === 0) yield; const t = i / rate, q = Math.min(0.75, 0.12 + (t / tail) * 0.6); lp += (r() - lp) * (1 - q); d[i] = lp * Math.exp((-6.9 * t) / tail); } for (let e = 0; e < 6; e++) { const i = Math.round((first * (1 + e * 0.7) + Math.abs(r()) * 0.004) * rate); if (i < n) d[i] += (0.9 - e * 0.12) * (r() > 0 ? 1 : -1); } let m = 0; for (let i = 0; i < n; i++) m += d[i] * d[i]; const g = 1 / Math.sqrt(m); for (let i = 0; i < n; i++) d[i] *= g; }
    if (this.made.size > 3) this.made.clear(); this.made.set(k, b); return b;
  }
  /** how a place sounds from here: strength, how bright (Hz), left to right */
  private from(o: Shot): [number, number, number] {
    if (!o.at) return [1, o.dull ?? 18000, o.side ?? 0]; const E = o.way === "street" ? this.step : this.ear, dx = o.at.x - E.x, dz = o.at.z - E.z, d = Math.hypot(dx, dz), near = o.near ?? 3, far = o.far ?? 60; if (d >= far) return [0, 1000, 0];
    const back = this.indoors && o.way !== "street" ? 0 : this.hidden(o.at.x, o.at.z), g = (near / Math.max(near, d)) ** (this.indoors && o.way !== "street" ? 0.6 : 1) * Math.min(1, (far - d) / (far * 0.35)) * mix(1, 0.42, back), hi = Math.min(o.dull ?? 18000, 17000 * Math.exp(-d / 55) + 500); return [g, mix(hi, Math.min(hi, 850), back), Math.max(-0.8, Math.min(0.8, ((dx * E.rx + dz * E.rz) / Math.max(d, 0.01)) * Math.min(1, d / 2.5) * 0.85))];
  }
  private free(rank: number, strength: number): Channel | null {
    const t = this.ctx.currentTime; let n = 0, idle: Channel | null = null, least: Channel | null = null; for (const q of this.all) { if (q.src && !q.key && q.until < t) { q.src.disconnect(); q.src = null; } if (!q.src) idle = q; else { n++; if (!q.key && q.until - t < 1e6 && q.rank * 10 + q.level < (least ? least.rank * 10 + least.level : 1e9)) least = q; } }
    // A replacement overlaps the source fading out and needs another filter. On phones leave
    // space for the learner's own feet (up to three contacts overlap in a sprint). Loops retry next tick.
    if (this.most === 24 && n >= this.most - (rank < 1 ? 3 : 0)) return null;
    if (n < this.most) return idle ?? this.channel(); if (!least || least.rank * 10 + least.level >= rank * 10 + strength) return null; this.stop(least, 0.02); return this.channelAfter(least);
  }
  private channelAfter(q: Channel): Channel { this.all.splice(this.all.indexOf(q), 1); setTimeout(() => q.end.disconnect(), 200); return this.channel(); }
  private stop(q: Channel, fade: number) { const t = this.ctx.currentTime; q.g.gain.cancelScheduledValues(t); q.g.gain.setTargetAtTime(0, t, fade / 3); try { q.src?.stop(t + fade * 1.6); } catch { /* it has ended */ } }
  private wire(q: Channel, way: Way) { if (q.way === way) return; q.end.disconnect(); q.end.connect(this.ways[way]); q.way = way; }
  /** A pause may leave the desk idle for a long time. Release even if nobody asks for another channel. */
  private source(q: Channel) {
    const s = this.ctx.createBufferSource();
    s.onended = () => {
      s.onended = null;
      s.disconnect();
      if (q.src === s) { q.src = null; q.until = 0; } // the same channel may already be playing the next step
    };
    return s;
  }
  /** Plays one of a sound's takes once, never the same twice in a row. Returns how long it is (s), or 0. */
  shot(name: string, loud: number, o: Shot = {}): number {
    const S = this.store.get(name); if (!S) return 0; const [k, hi, side] = this.from(o); let g = lin(loud) * k; if (g < 0.0006) return 0; const q = this.free(o.rank ?? 0.5, g); if (!q) return 0;
    let i = o.take ?? Math.floor(this.r() * S.bufs.length); if (o.take === undefined && S.bufs.length > 1 && i === S.last) i = (i + 1) % S.bufs.length; i %= S.bufs.length; S.last = i; const b = S.bufs[i], c = this.ctx, t = c.currentTime + (o.in ?? 0), rate = (o.rate ?? 1) * (0.97 + this.r() * 0.06), len = b.duration / rate;
    // Reduce the whole take, preserving its attack. Apply distance even to a loud take.
    if (o.peak !== undefined && S.peaks[i]) g = Math.min(g, k * lin(o.peak) / S.peaks[i]);
    this.wire(q, o.way ?? "me"); const s = this.source(q); s.buffer = b; s.playbackRate.value = rate; q.g.gain.cancelScheduledValues(0); q.g.gain.setValueAtTime(g, c.currentTime); q.f.frequency.cancelScheduledValues(0); q.f.frequency.setValueAtTime(hi, c.currentTime); if (q.p) { q.p.pan.cancelScheduledValues(0); q.p.pan.setValueAtTime(side, c.currentTime); } s.connect(q.g); s.start(t); s.stop(t + len + 0.01); q.src = s; q.until = t + len + 0.03; q.rank = o.rank ?? 0.5; q.level = g; q.key = null; return len;
  }
  /** Keeps a sound that goes round at this loudness from now on (`loud` null: not to be heard; it stops after a while). Returns whether it plays, and since when. */
  loop(key: string, name: string, loud: number | null, o: Shot = {}, ease = 0.4): { from: number } | null {
    let q = this.loops.get(key); const c = this.ctx, t = c.currentTime, [k, hi, side] = loud === null ? [0, 1000, 0] : this.from(o), g = loud === null ? 0 : lin(loud) * k;
    if (!q) { if (g < 0.0008) return null; const S = this.store.get(name); if (!S) return null; const f = this.free(0.9, g); if (!f) return null; q = f; const b = S.bufs[(o.take ?? 0) % S.bufs.length], s = this.source(q); s.buffer = b; s.loop = true; s.playbackRate.value = o.rate ?? 1; q.g.gain.cancelScheduledValues(0); q.g.gain.setValueAtTime(0, t); q.f.frequency.cancelScheduledValues(0); q.f.frequency.setValueAtTime(hi, t); if (q.p) { q.p.pan.cancelScheduledValues(0); q.p.pan.setValueAtTime(side, t); } this.wire(q, o.way ?? "street"); s.connect(q.g); const off = (o.start ?? this.r() * b.duration) % b.duration; s.start(t, off); q.src = s; q.until = 1e9; q.key = key; q.rank = 1; q.quiet = 0; q.from = t - off; this.loops.set(key, q); }
    this.wire(q, o.way ?? "street"); q.level = g; q.g.gain.setTargetAtTime(g, t, ease / 2); if (g > 0) { q.f.frequency.setTargetAtTime(hi, t, 0.15); q.p?.pan.setTargetAtTime(side, t, 0.12); if (o.rate) q.src!.playbackRate.setTargetAtTime(o.rate, t, 0.12); }
    if (g < 0.0008) { q.quiet ||= t; if (t - q.quiet > 2.5) { this.end(key); return null; } } else q.quiet = 0; return { from: q.from };
  }
  /** The same for what must not be known again when it comes round (a murmur, leaves): twice, at two paces, now one ahead and now the other. */
  pair(key: string, name: string, loud: number | null, o: Shot = {}, ease = 0.8) { const t = this.ctx.currentTime, w = Math.sin(t * 0.171 + key.length) * 3.2 + Math.sin(t * 0.083) * 1.6, r = o.rate ?? 1; this.loop(key, name, loud === null ? null : loud - 3 + w, o, ease); this.loop(`${key} 2`, name, loud === null ? null : loud - 3 - w, { ...o, rate: r * 0.917 }, ease); }
  end(key: string) { const q = this.loops.get(key); if (!q) return; this.loops.delete(key); this.stop(q, 0.15); q.key = null; q.until = this.ctx.currentTime + 0.4; }
  /** Everything stops (the game is somewhere else, or silent). */
  hush(way?: Way) { for (const [k, q] of this.loops) if (!way || q.way === way) this.end(k); const t = this.ctx.currentTime; for (const q of this.all) if ((!way || q.way === way) && q.src && q.until > t + 0.4) { this.stop(q, 0.2); q.until = t + 0.4; } }
  /** how many play at once just now */
  get busy() { const t = this.ctx.currentTime; return this.all.filter((q) => q.src && q.until > t).length; }
  /** how loud a loop is just now, 0 if it doesn't play */
  level(key: string) { return this.loops.get(key)?.level ?? 0; }
  dispose() { this.hush(); setTimeout(() => { for (const q of this.all) q.end.disconnect(); this.master.disconnect(); }, 500); }
}
