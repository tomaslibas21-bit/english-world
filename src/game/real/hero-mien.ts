// What goes on in the faces of the two main characters: they blink, their look wanders a little, breath goes in and out, a sprint takes some effort.
// Never the same for long, and never much of it. (what the mouth says comes from outside; targets: briefs/review-33.md and 34, head and eyes)
interface Said { open: number; wide: number; round: number; teeth: number; loud: number }
/** what the mover (hero-move.ts) says about the face */
interface Told { smile: number; brows: number; gasp: number; eyes: { x: number; y: number }; /** what a talk does (hero-move.ts, Mood) */ mood: { blink: boolean; seek: number; say: { hurts?: boolean } | null } }
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, held = (x: number) => Math.min(1, Math.max(0, x));

export class Mien {
  /** how much they run, and how hard, as one sees it (0 to 1) */ effort = 0; hard = 0; /** where the eyes look (radians: to their left, up) */ readonly eyes = { x: 0, y: 0 }; /** how far each shape of the face is on (0 to 1) */ readonly set: Record<string, number> = {};
  private ache = 0; private t: number; private next = 2; private lid = 9; private to = { x: 0, y: 0 }; private look = { x: 0, y: 0 }; private stay = 0.5; private was = 0; private out = 0;
  constructor(private man: boolean, private r: () => number) { this.t = r() * 60; }
  /** `run`: how much of what they do is running (0 to 1); `v`: how fast (m/s); `busy`: somebody or something has their eyes; `talk`: they speak (0 to 1) */
  update(dt: number, run: number, v: number, busy: boolean, m: Told, mouth: Said, talk: number) {
    const { man, r, to, look, set } = this; this.t += dt; const e = (this.effort += (run - this.effort) * (1 - Math.exp(-dt * 2.2))), h = (this.hard += (run * ss(5.4, 7.2, v) - this.hard) * (1 - Math.exp(-dt * 0.8))), t = this.t;
    // two slow waves, never in step: how glad they are of it, how much it costs them
    const a = Math.sin(t * 0.73) * 0.6 + Math.sin(t * 1.31 + 2) * 0.4, b = Math.sin(t * 0.47 + 1) * 0.6 + Math.sin(t * 1.07 + 4) * 0.4, toil = h * Math.max(0, b);
    // the look: three to seven degrees here and there while they run, straight ahead in between; less where they stand; none of it where somebody is looked at
    this.stay -= dt; if (this.stay < 0) { const far = busy ? 0 : 0.035 + 0.04 * e, was = to.x; if (r() < 0.38) { to.x = 0.01 * (r() - 0.5); to.y = -0.012 * e; } else { to.x = (r() < 0.5 ? -1 : 1) * far * (0.65 + 0.65 * r()); to.y = (r() - 0.5) * far * 0.8 - 0.012 * e; } this.stay = (busy ? 1.2 : 0.35) + (1.5 - 0.5 * e) * r(); if (Math.abs(to.x - was) > 0.08 && r() < 0.22) this.next = Math.min(this.next, 0.02); /* (with a longer way for the eyes the lids often close) */ }
    { const k = 1 - Math.exp(-dt * 42); look.x += ((busy ? 0 : to.x) - look.x) * k; look.y += ((busy ? 0 : to.y) - look.y) * k; } this.eyes.x = m.eyes.x + look.x; this.eyes.y = m.eyes.y + look.y;
    // the lids: shut in 50 ms, open again in 90
    /* (they close where a thought ends, theirs or the other's) */ if (m.mood.blink) { m.mood.blink = false; if (this.lid > 0.7) this.next = 0; } this.next -= dt; this.lid += dt; if (this.next < 0) { this.lid = 0; this.next = 2 + r() * 3; } const shut = this.lid < 0.055 ? ss(0, 0.050, this.lid) : 1 - ss(0.060, 0.150, this.lid);
    /* (at rest a lid covers the top of the iris, and the lower one lies on its edge: 1.4 mm down, 0.4 up; wide open is how one looks startled, half shut is how one looks stern. A look down takes it along) */ const rest = (man ? 0.135 : 0.175) * (1 - 0.6 * Math.min(1, m.brows)) + 0.015 * e + 0.35 * Math.max(0, -this.eyes.y);
    // breath: the mover's own (the chest has it, too): in through parted lips, out through rounder ones
    this.out += (held((this.was - m.gasp) / Math.max(dt, 1e-3) / 0.9) - this.out) * (1 - Math.exp(-dt * 14)); this.was = m.gasp;
    /* (her face at rest is at rest: the trace of a smile the mover gives it all the time is taken off, a real one stays whole) */ this.ache += ((m.mood.say?.hurts ? 1 : 0) - this.ache) * (1 - Math.exp(-dt * 7)); const glad = (man ? m.smile : Math.max(0, (m.smile - 0.15) / 0.85)) * (1 - 0.9 * this.ache);
    set.blink = rest + (1 - rest) * shut; set.smile = Math.min(1, glad + (1 - glad) * e * (man ? 0.11 : 0.19) * (0.85 + 0.3 * a - 0.35 * toil) * (1 - talk)); /* (corners a little up: whoever runs for pleasure looks neither stern nor amused) */
    /* (a smile reaches the eyes; in a sprint, now and then, the lower lids go up and the brows come together, for two or three seconds) */ set.squint = Math.max(0.17, 0.40 * glad, e * ((man ? 0.23 : 0.20) + 0.04 * a) + 0.12 * toil) * (1 - shut);
    set.open = Math.min(0.7, Math.max(mouth.open * 0.62, 0.17 * m.gasp + 0.05 * e)); set.wide = mouth.wide * 0.55; set.round = mouth.round * 0.7 * (1 - mouth.wide) + 0.13 * this.out * e * (1 - talk); set.press = talk * Math.max(0, 0.25 - mouth.open) * 1.4 * (mouth.loud > 0.08 ? 1 : 0);
    /* (looking for a word: lips a little apart, then together; the inner ends of the brows go up; they do, too, where something hurts) */ const sk = m.mood.seek; if (sk < 3) { set.open = Math.max(set.open, 0.085 * ss(0, 0.12, sk) * ss(0.72, 0.58, sk)); set.press = Math.max(set.press, 0.42 * ss(0.62, 0.74, sk) * ss(1.35, 1.15, sk)); }
    set.brows = Math.max(0, m.brows + e * ((man ? 0.07 : 0.13) + 0.04 * a - 0.08 * toil)); set.worry = (man ? 0.05 : 0.04) * (1 - 0.7 * e) + 0.12 * m.brows + (man ? 0.09 : 0.05) * toil + 0.62 * this.ache + 0.40 * ss(0.2, 0.42, sk) * ss(1.6, 1.25, sk); return set;
  }
}
