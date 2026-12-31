// How much this computer draws (computers only; phones have their own drawing). Two things are chosen, by itself: how finely things are made (full, middle, light: one line in the settings, ui/steps.ts) and with how
// many points the scene is drawn. The points come first, because nobody sees them: the last pictures together make the one on the screen as fine as the page (shaders/steady.ts), however many each of them has.
// The aim is one picture after the other at the same distance: sixty a second where that goes with a clear picture, else forty (screens that show 120) or thirty, evenly. A picture that comes late is what one feels as
// jerking, so it gives way at once, and tries more again only after a quiet while, and more and more seldom if it was too much. But never a picture so coarse that whatever moves is smeared, only to keep the sixty:
// on 31 December a busy laptop on its battery drew 0.6 million points for a page of six, and thirty times a second all the same. (Until then a Mac's graphics chip got a short break every ten to twenty seconds, or it is
// turned down to a third: an eighth of a second in which the picture stood still, and that was seen. Turned down it still draws thirty good ones a second, so it is left alone.)
import * as THREE from "three";

export type Name = "full" | "middle" | "light";
const P2 = new THREE.Vector2();
interface Step { name: Name; /** how far away people, plants and small things are still drawn finely */ reach: number; /** the sun's fine shade, points wide */ sun: number; /** the shade of what moves */ moving: number; /** looks round a point for what is out of focus */ looks: number; /** looks round a point for the shade between things */ close: number; /** a person's own shade: this part of their single hairs */ hairs: number; /** picture points for a point of the page, at most */ ratio: number; /** the scene is drawn with this part of them each way and brought to full size at the end, its edges kept sharp (shaders/wide.ts) */ scale: number }
const FULL: Step = { name: "full", reach: 1, sun: 4096, moving: 2048, looks: 44, close: 12, hairs: 1, ratio: 1.75, scale: 1 };
const KINDS: Record<Name, Step> = { full: FULL,
  middle: { name: "middle", reach: 0.8, sun: 3072, moving: 1536, looks: 30, close: 9, hairs: 0.7, ratio: 1.6, scale: 1 },
  light: { name: "light", reach: 0.6, sun: 2048, moving: 1024, looks: 20, close: 7, hairs: 0.4, ratio: 1.4, scale: 1 } };
const ORDER: Name[] = ["light", "middle", "full"];
/** With how many points the scene may be drawn, in millions, from the most to the fewest. */
export const POINTS = [5.2, 4.2, 3.4, 2.8, 2.3, 1.9, 1.55, 1.25, 1.0, 0.8, 0.62];
const KEEP = "puerto-colibri-picture";
/** How large the scene is drawn just now (points): what the page shows, or less. */
export const drawnSize = (r: THREE.WebGLRenderer, to: THREE.Vector2) => { r.getDrawingBufferSize(to); if (PACE.scale < 1) to.set(Math.max(2, Math.round(to.x * PACE.scale)), Math.max(2, Math.round(to.y * PACE.scale))); return to; };
/** What holds now: whoever draws asks here. (Phones and the sample pages: always full, their own numbers are small enough.) `n` counts the changes in how finely things are made. */
export const PACE: Step & { /** counts the changes */ n: number } = { ...FULL, n: 0 };

/** Where a machine begins, by what it says of itself: how finely, and with how many points (which of POINTS); then the most it may come to. A laptop that could just about do more isn't pushed there: with nothing in reserve the next full street makes it late. */
export function guess(card: string, memory: number, cores: number): [Name, number, Name, number] {
  const c = card.toLowerCase(); let r: [Name, number, Name, number] = ["middle", 6, "full", 3];
  if (/swiftshader|llvmpipe|basic render|software/.test(c)) return ["light", 10, "light", 10];
  if (/\brtx\b|\bgtx 1[0-9]|radeon (rx|pro)|apple m\d+ (max|ultra)|\barc\b/.test(c)) r = ["full", 2, "full", 0];
  else if (/apple m\d+ pro|\bgtx 9[5-8]|quadro/.test(c)) r = ["middle", 6, "full", 4]; /* (at full fineness from the first step one picture in five came late on such a laptop, and the way back up took minutes) */
  else if (/apple (m\d|gpu)|geforce mx[2-5]|radeon.*\b[679]\d\d[ms]\b/.test(c)) r = ["middle", 7, "full", 5];
  else if (/\b(u?hd) graphics( [2-6]\d\d\d?)?\b|gma|radeon.*\b(r[2-7]|hd)\b|geforce (8|9|gt|[2-7]\d\dm)|mali|adreno|powervr/.test(c)) r = ["light", 8, "middle", 7];
  if ((memory && memory <= 4) || (cores && cores <= 4)) { const less = (n: Name): Name => (n === "full" ? "middle" : "light"); r = [less(r[0]), Math.min(POINTS.length - 1, r[1] + 1), less(r[2]), r[3] + 1]; } return r;
}
/** With fewer points than this (which of POINTS: 1.55 million) sixty a second aren't worth it: whatever moves is smeared. Then rather a slower beat, and a clear picture. */
const CLEAR = 6;
/** How many points the page itself may have (millions): what the last pictures are joined into. The more it has, the longer each point waits for a new look, and the more of the card's time goes into that alone. */
const page = (card: string) => (/\brtx\b|radeon (rx|pro)|apple m\d+ (max|ultra)|\barc\b/i.test(card) ? 8.3 : /apple m\d+ pro|\bgtx/i.test(card) ? 4.2 : /apple/i.test(card) ? 3.6 : /swiftshader|llvmpipe|basic render|software/i.test(card) ? 9 : 2.6);
interface Kept { choice?: Name; name?: Name; px?: number; slow?: 0 | 1 | 2; card?: string; /** when that was reached (ms) */ when?: number }
const read = (): Kept => { try { return JSON.parse(localStorage.getItem(KEEP) ?? "{}") as Kept; } catch { return {}; } }, write = (k: Kept) => { try { localStorage.setItem(KEEP, JSON.stringify(k)); } catch { /* (no store: it begins anew each time) */ } };

/** When the next picture is due. A screen that shows a hundred and twenty a second gets one for every second of them: sixty, evenly, are smoother than a hundred now and seventy then. */
export class Beat {
  private last = -1e9; private prev = 0; private gaps: number[] = []; /** ms between two of the screen's pictures */ gap = 1000 / 60; private unlike = 0;
  /** 0: sixty a second. The machine can't do it: 1: forty, where the screen's own beat has them; 2: thirty; always evenly */ slow: 0 | 1 | 2 = 0;
  /** ms from one of ours to the next */
  get ms() { return this.gap * this.every; }
  get every() { const full = Math.max(1, Math.round(16.2 / this.gap)); return this.slow === 0 ? full : this.slow === 1 ? this.between ?? full * 2 : full * 2; }
  /** every how many of the screen's pictures make about forty a second, if there is such a beat between the full one and half of it */
  get between(): number | null { const full = Math.max(1, Math.round(16.2 / this.gap)), n = Math.round(25 / this.gap), ms = n * this.gap; return n > full && n < full * 2 && ms > 20 && ms < 28 ? n : null; }
  /** `t`: the time the browser gives with each of the screen's pictures */
  due(t: number) {
    const d = t - this.prev; this.prev = t; if (d > 2 && d < 40) { this.gaps.push(d); if (this.gaps.length > 40) this.gaps.shift(); if (this.gaps.length > 9) { const g = Math.min(1000 / 60, Math.max(4, [...this.gaps].sort((a, b) => a - b)[this.gaps.length >> 2])); /* (never more than a sixtieth: where the page or the card is busy all the time, it hears of every second one only. So the shortest one holds, until for some seconds none came like that: another screen) */ this.unlike = d < this.gap * 1.2 ? 0 : this.unlike + 1; if (g < this.gap * 0.9 || this.unlike > 240) { this.gap = g; this.unlike = 0; } } }
    if (t - this.last < (this.every - 0.4) * this.gap && t >= this.last) return false; this.last = t; return true;
  }
}

/** The game's own. */
export const BEAT = new Beat();

export class Pace {
  /** what the learner has chosen, or null: by itself */ choice: Name | null; name: Name; /** which of POINTS */ px: number;
  private was = 0; private n = 0; private late = 0; /** late through the page's own work */ private mine = 0; private long = false; private span = 0; private page = 0; private quiet = 0; private good = 0; private card: string; /** what suits this machine, by what it says of itself */ private fit: ReturnType<typeof guess>; /** how long it waits before it tries more again (s), and what it last tried and when */ private wait = 14; private tried = 0; private fixed = false; /** how many of the last looks were bad */ private bad = 0;
  /** when it last tried a faster beat again; how long it goes on evenly before it does (s): another program may have been busy (a film being cut, another page), but each time it was too much three times as long, for the change is felt, too; since when it goes at this beat */ private bold = 0; private again = 60; private since = 0;
  constructor(private r: THREE.WebGLRenderer, private beat = BEAT) {
    const gl = r.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); this.card = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); if (import.meta.env?.VITE_LAG) Object.assign(window, { __P: { PACE, BEAT: beat, me: this } }); /* (for a test build: tools/real/status/pace.md) */ const asked = new URLSearchParams(location.search).get("picture"), k = read(), same = k.card === this.card && Date.now() - (k.when ?? 0) < 12 * 3600000;
    this.fixed = !!asked && asked in KINDS; this.choice = this.fixed ? (asked as Name) : k.choice && k.choice in KINDS ? k.choice : null; const nav = navigator as Navigator & { deviceMemory?: number };
    this.fit = guess(this.card, nav.deviceMemory ?? 0, nav.hardwareConcurrency ?? 0); /* (what it came to last time holds for half a day, but it begins two steps lower at most: it may have been busy with something else) */ if (same && !this.fixed && (k.slow === 1 || k.slow === 2)) this.beat.slow = k.slow;
    this.name = this.choice ?? (same && k.name && k.name in KINDS ? ORDER[Math.max(ORDER.indexOf(k.name), ORDER.indexOf(this.fit[0]) - 1)] : this.fit[0]); this.px = same && k.px !== undefined && POINTS[k.px] ? Math.min(k.px, this.start + 2) : this.start; this.make();
  }
  /** With how many points it begins at this beat, and the most it comes to: a slower beat has time for more. */
  private get start() { return Math.max(0, this.fit[1] - (this.beat.slow ? 2 : 0)); } private get most() { return Math.max(0, this.fit[3] - (this.beat.slow ? 2 : 0)); }
  /** Takes over how finely things are made (that makes the shades' pictures anew). */
  private make() { const n = PACE.n + 1, k = KINDS[this.name]; if (PACE.name !== k.name || PACE.n === 0) { Object.assign(PACE, k); PACE.n = n; } this.points(); }
  /** Takes over with how many points it is drawn: for the page as large as it is now. */
  points() { const s = this.r.getDrawingBufferSize(P2), all = (s.x * s.y) / 1e6; PACE.scale = this.fixed && this.name === "full" ? 0.87 : Math.min(1, Math.max(0.4, Math.sqrt(POINTS[this.px] / Math.max(0.1, all)))); if (PACE.scale > 0.96) PACE.scale = 1; }
  private keep() { write({ card: this.card, name: this.name, px: this.px, slow: this.beat.slow, when: Date.now(), ...(this.choice && !this.fixed ? { choice: this.choice } : {}) }); }
  private fresh(now: number, ms: number) { if (ms > 1000) this.bad = 0; this.n = this.late = this.mine = this.span = this.page = 0; this.quiet = Math.max(this.quiet, now + ms); }
  /** The learner's own choice (null: by itself again): how finely; with how many points stays the machine's business. */
  choose(c: Name | null) { this.choice = c; this.fixed = false; this.name = c ?? this.name; this.wait = 14; this.tried = this.good = 0; this.make(); this.fresh(performance.now(), 2500); this.keep(); }
  /** `far`: how much too long the pictures take, on average (1: just right) */
  private down(k: number, now: number, far: number) {
    if (this.tried && now - this.tried < 25000) this.wait = Math.min(600, this.wait * 2.5); /* (it was too much) */ this.tried = 0; this.good = 0; if (this.bold && now - this.bold < 40000) { this.again = Math.min(1800, this.again * 3); this.slower(now); return; }
    // (the page's own thread takes the time, not the card: fewer points would not help, less that moves about does)
    const slow = this.page / Math.max(1, this.n) > this.beat.ms * 0.8, i = ORDER.indexOf(this.name), last = this.beat.slow === 2 || (this.beat.slow === 1 && !this.beat.between), clear = Math.max(CLEAR, this.start);
    if (slow && !this.choice && i > 0) this.name = ORDER[i - 1]; else if (!last && (this.px >= clear || far > 1.35 || slow)) { this.slower(now); return; } else if (!last) this.px = Math.min(clear, this.px + k); else if (this.px < CLEAR + 1) this.px = Math.min(CLEAR + 1, this.px + k); else if (!this.choice && i > 0) this.name = ORDER[i - 1]; else this.px = Math.min(POINTS.length - 1, this.px + k); this.make(); this.keep();
  }
  /** Fewer pictures a second, but evenly, and each a good one. */
  private slower(now: number) { this.bold = 0; this.since = now; this.beat.slow = this.beat.slow === 0 && this.beat.between ? 1 : 2; this.px = Math.min(this.px, this.start); this.make(); this.keep(); }
  private up(now: number) {
    this.good = 0; const i = ORDER.indexOf(this.name);
    if (this.px > this.start && PACE.scale < 1) this.px = Math.max(this.start, this.px - 2); else if (!this.choice && i < ORDER.indexOf(this.fit[2])) this.name = ORDER[i + 1]; else if (this.px > this.most && PACE.scale < 1) this.px--;
    /* (what one sees first; then the faster beat: it may have been something else that kept the card busy, a film being cut or another page, and is over) */
    else if (this.beat.slow && now - this.since > this.again * 1000) { this.beat.slow = this.beat.slow === 2 && this.beat.between ? 1 : 0; this.bold = this.since = now; this.px = Math.max(this.px, this.fit[1]); this.make(); return; } else return; this.tried = now; this.make(); this.keep();
  }
  /** After every picture. `t`: the time the browser gave with it; `calm`: nobody talks, the first flight is over; `busy`: pictures are being made smaller between two of the game's (squeeze.ts), which goes on for minutes and costs a little: more is tried later then; `page`: how long the page's own thread worked at it (ms);
   *  `wait`: how long after `t` the page came to it at all; `making`: something is being fetched or made meanwhile. */
  frame(t: number, calm: boolean, busy = false, page = 0, wait = 0, making = false) {
    this.points(); const d = t - this.was; this.was = t; if (d > 600 || d <= 0 || document.hidden) { this.good = 0; this.fresh(t, 1200); return; } if (t < this.quiet || this.fixed) return;
    this.n++; this.span += d; this.page += page; const own = wait > this.beat.ms * 0.3 || this.long; this.long = page > this.beat.ms * 0.95 || wait > this.beat.ms * 0.3; if (d > this.beat.ms * 1.3) { if (own) this.mine++; else this.late++; }
    // (whose fault is a late picture? Where the page came to it late, or had worked too long at the one before, it is the page's own thread: something was being made. Fewer points would not help there, and it passes.
    //  And one long picture is a hitch, not a load: only where several come late is there too much to draw. While a place is still being made that takes a longer look: the card is busy with new things then, too)
    if (this.span < (making ? 2600 : 900) || this.n < 14) return; const share = this.late / this.n, mean = this.span / this.n / this.beat.ms, heavy = this.mine / this.n > 0.2 && this.page / this.n > this.beat.ms * 0.8;
    if ((share > (making ? 0.3 : 0.07) && this.late > 3) || (heavy && !making)) {
      // (a hitch, something that is looked at for the first time, makes a dozen late and is over: only what is bad twice in a row is too much. While it isn't clear yet it isn't good either)
      if (++this.bad < 2) { this.good = 0; this.fresh(t, 0); return; }
      const k = mean > 1.9 ? 4 : mean > 1.45 ? 3 : mean > 1.2 ? 2 : 1; this.bad = 0; this.down(k, t, mean); this.fresh(t, 700); return; } this.bad = 0;
    const half = this.beat.slow > 0; /* (at a slower beat a single hitch among so few pictures says nothing, nor does what is being made) */ this.good = (share < 0.03 || (half && this.late < 2)) && !making ? this.good + this.span / 1000 : half && making ? this.good : Math.max(0, this.good - 2);
    this.fresh(t, 0); if (this.good > this.wait * (busy ? 1.5 : 1) * (this.px > this.start ? 0.5 : 1) /* (back to what suits this machine: soon) */ && calm) { this.up(t); this.fresh(t, 700); }
  }
  /** Picture points for a point of the page. */
  get ratio() { const s = this.r.getSize(P2); return Math.min(window.devicePixelRatio || 1, FULL.ratio, Math.max(0.75, Math.sqrt((page(this.card) * 1e6) / Math.max(1, s.x * s.y)))); }
}
