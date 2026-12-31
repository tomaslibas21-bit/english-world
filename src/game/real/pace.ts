// How much this computer draws (computers only; phones have their own drawing). Two things are chosen, by itself: how finely things are made (full, middle, light: one line in the settings, ui/steps.ts) and with how
// many points the scene is drawn. The points come first, because nobody sees them: the last pictures together make the one on the screen as fine as the page (shaders/steady.ts), however many each of them has.
// The aim is one picture after the other at the same distance, sixty a second. A picture that comes late is what one feels as jerking. So it gives way at once, by as much as is missing, and tries more again only
// after a quiet while, and more and more seldom if it was too much. And on a Mac the graphics chip needs a short break now and then, or it is turned down to a third (`Beat.rest`).
import * as THREE from "three";
import { quiet } from "./turns";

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
interface Kept { choice?: Name; name?: Name; px?: number; card?: string; /** when that was reached (ms) */ when?: number }
const read = (): Kept => { try { return JSON.parse(localStorage.getItem(KEEP) ?? "{}") as Kept; } catch { return {}; } }, write = (k: Kept) => { try { localStorage.setItem(KEEP, JSON.stringify(k)); } catch { /* (no store: it begins anew each time) */ } };

/** How long the graphics chip may work without a break (ms): where a break wouldn't be noticed, and at most. And how long a break has to be once it is held down (a third of a second isn't enough), and how often there may be one like that. */
const SOON = 10000, LONGEST = 20500, DEEP = 650, SELDOM = 30000;
/** When the next picture is due. A screen that shows a hundred and twenty a second gets one for every second of them: sixty, evenly, are smoother than a hundred now and seventy then. */
export class Beat {
  private last = -1e9; private prev = 0; private gaps: number[] = []; /** ms between two of the screen's pictures */ gap = 1000 / 60; /** the machine can't do it: half as many, but evenly */ half = false;
  /** ms from one of ours to the next */
  get ms() { return this.gap * this.every; }
  get every() { return Math.max(1, Math.round(16.2 / this.gap)) * (this.half ? 2 : 1); }
  /** A Mac's graphics chip that has had something to draw without a break for 23 seconds is held at a third of its clock from then on, however much there is to draw: sixty pictures a second become thirty-seven, for as long
   *  as one goes on. (Measured on an M2 Pro on 26 December, standing still and running, many times over: 23 seconds each time.) A break of an eighth of a second and it counts anew; one of a tenth isn't enough, and
   *  once it is held down it takes more than half a second. So it gets one in time: when nobody moves, if there is such a moment, at the latest after `LONGEST`. Only a break in which nothing at all is asked of it is one: what is being made beside the game
   *  waits (turns.ts, `quiet`), and it counts from when the chip is through with what it had (`through`). When the page is busy and no picture comes, the chip may well have been, too: that doesn't count. `rest`: how long it is (ms; 0: this machine needs none). */
  rest = 0; /** the view stands still, or nobody says anything just now (whoever draws says so with every picture) */ still = false; /** something is being made or fetched just now: three breaks in fourteen that fell into such a moment didn't count, so the next one comes after half the time */ unsure = false; private rested = -1e9; private deep = -1e9; private pause: { from: number; long: number; /** when it was last seen at work, and since when it has nothing to do */ busy: number; idle: number; done: () => boolean } | null = null;
  /** Asks the card: what comes back says whether it is through with everything it has been sent so far. */ through: () => () => boolean = () => () => true;
  drop() { if (this.pause) { this.pause = null; quiet(false); } }
  private stop(t: number, long: number) { this.pause = { from: t, long, busy: t, idle: 0, done: this.through() }; quiet(true); }
  /** Picture after picture comes late: it may be held down. A long break sets it free; if that wasn't it, there is too much to draw (false: there was one not long ago). */
  relieve(t: number): boolean { if (!this.rest || t - this.deep < SELDOM) return false; this.deep = t; this.stop(t, DEEP); return true; }
  /** `t`: the time the browser gives with each of the screen's pictures */
  due(t: number) {
    if (this.rest) {
      const P = this.pause; if (P) { if (!P.idle) { if (P.done() || t - P.from > 90) P.idle = (P.busy + t) / 2; else P.busy = t; } if (t >= P.from && t - P.from < 1000 && (!P.idle || t - P.idle < P.long - 4)) return false; this.pause = null; this.rested = this.unsure ? t - LONGEST / 2 : t; quiet(false); }
      else { if (t - this.last > 1000 && t - this.rested > 5000) this.rested = -1e9; /* (the first one, or nobody was looking: a break to begin with, nobody sees it there) */ if (t - this.rested > (this.still ? SOON : LONGEST)) { this.stop(t, this.rest); return false; } }
    }
    const d = t - this.prev; this.prev = t; if (d > 2 && d < 40) { this.gaps.push(d); if (this.gaps.length > 40) this.gaps.shift(); if (this.gaps.length > 9) this.gap = Math.min(1000 / 60, Math.max(4, [...this.gaps].sort((a, b) => a - b)[this.gaps.length >> 2])); /* (never more than a sixtieth: where the page is busy all the time, it hears of every second one only) */ }
    if (t - this.last < (this.every - 0.4) * this.gap && t >= this.last) return false; this.last = t; return true;
  }
}

/** The game's own. */
export const BEAT = new Beat();

export class Pace {
  /** what the learner has chosen, or null: by itself */ choice: Name | null; name: Name; /** which of POINTS */ px: number;
  private was = 0; private n = 0; private late = 0; /** late through the page's own work */ private mine = 0; private long = false; private span = 0; private page = 0; private quiet = 0; private good = 0; private card: string; /** what suits this machine, by what it says of itself */ private fit: ReturnType<typeof guess>; /** how long it waits before it tries more again (s), and what it last tried and when */ private wait = 14; private tried = 0; private fixed = false; private poor = 0; /** how many of the last looks were bad */ private bad = 0; /** when it last tried the full beat again after half of it; how long it waits at half before it does (s): not long, for as a rule another program was busy (a film being cut, another page) and is through, but longer each time it was too much; when it last came down to half */ private bold = 0; private again = 4; private halved = -1e9; /** the last two thirds of a second, for a chip that is held down; `slow`: how often it wasn't through with a picture by the time the next one was drawn, of `asked` */ private held = { n: 0, late: 0, mine: 0, span: 0, bad: 0, slow: 0, asked: 0, done: null as (() => boolean) | null };
  constructor(private r: THREE.WebGLRenderer, private beat = BEAT) {
    const gl = r.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); this.card = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); if (/apple/i.test(this.card) && /mac/i.test(navigator.userAgent)) { beat.rest = 126; const G = gl as WebGL2RenderingContext; let gen = 0; r.domElement.addEventListener("webglcontextlost", () => { gen++; this.held.done = null; beat.drop(); }); beat.through = () => { if (G.isContextLost()) return () => true; const g0 = gen, f = G.fenceSync(G.SYNC_GPU_COMMANDS_COMPLETE, 0); G.flush(); return () => { if (!f || gen !== g0 || G.isContextLost()) return true; if (G.clientWaitSync(f, 0, 0) === G.TIMEOUT_EXPIRED) return false; G.deleteSync(f); return true; }; }; } if (import.meta.env.VITE_LAG) Object.assign(window, { __P: { PACE, BEAT: beat, me: this } }); /* (for a test build: tools/real/status/lag-31.md) */ const asked = new URLSearchParams(location.search).get("picture"), k = read(), same = k.card === this.card && Date.now() - (k.when ?? 0) < 12 * 3600000;
    this.fixed = !!asked && asked in KINDS; this.choice = this.fixed ? (asked as Name) : k.choice && k.choice in KINDS ? k.choice : null; const nav = navigator as Navigator & { deviceMemory?: number };
    this.fit = guess(this.card, nav.deviceMemory ?? 0, nav.hardwareConcurrency ?? 0); /* (what it came to last time holds for half a day, but it begins two steps lower at most: it may have been busy with something else) */
    this.name = this.choice ?? (same && k.name && k.name in KINDS ? ORDER[Math.max(ORDER.indexOf(k.name), ORDER.indexOf(this.fit[0]) - 1)] : this.fit[0]); this.px = same && k.px !== undefined && POINTS[k.px] ? Math.min(k.px, this.fit[1] + 2) : this.fit[1]; this.make();
  }
  /** Takes over how finely things are made (that makes the shades' pictures anew). */
  private make() { const n = PACE.n + 1, k = KINDS[this.name]; if (PACE.name !== k.name || PACE.n === 0) { Object.assign(PACE, k); PACE.n = n; } this.points(); }
  /** Takes over with how many points it is drawn: for the page as large as it is now. */
  points() { const s = this.r.getDrawingBufferSize(P2), all = (s.x * s.y) / 1e6; PACE.scale = this.fixed && this.name === "full" ? 0.87 : Math.min(1, Math.max(0.4, Math.sqrt(POINTS[this.px] / Math.max(0.1, all)))); if (PACE.scale > 0.96) PACE.scale = 1; }
  private keep() { write({ card: this.card, name: this.name, px: this.px, when: Date.now(), ...(this.choice && !this.fixed ? { choice: this.choice } : {}) }); }
  private fresh(now: number, ms: number) { if (ms > 1000) this.bad = 0; this.n = this.late = this.mine = this.span = this.page = 0; this.quiet = Math.max(this.quiet, now + ms); }
  /** The learner's own choice (null: by itself again): how finely; with how many points stays the machine's business. */
  choose(c: Name | null) { this.choice = c; this.fixed = false; this.name = c ?? this.name; this.wait = 14; this.tried = this.good = 0; this.make(); this.fresh(performance.now(), 2500); this.keep(); }
  private down(k: number, now: number) {
    if (this.tried && now - this.tried < 25000) this.wait = Math.min(600, this.wait * 2.5); /* (it was too much) */ this.tried = 0; this.good = 0; if (this.bold && now - this.bold < 20000) { this.bold = 0; this.again = Math.min(90, this.again * 2.2); this.beat.half = true; return; } this.bold = 0;
    // (the page's own thread takes the time, not the card: fewer points would not help, less that moves about does)
    const slow = this.page / Math.max(1, this.n) > this.beat.ms * 0.8, i = ORDER.indexOf(this.name); if (slow && !this.choice && i > 0) this.name = ORDER[i - 1]; else if (this.px < POINTS.length - 1) this.px = Math.min(POINTS.length - 1, this.px + k); else if (!this.choice && i > 0) this.name = ORDER[i - 1]; else if (++this.poor > 3) { if (now - this.halved > 120000) this.again = 4; this.halved = now; this.beat.half = true; } this.make(); this.keep();
  }
  private up(now: number) {
    this.good = 0; const i = ORDER.indexOf(this.name);
    /* (the full beat first: that is what one feels. It may have been something else that kept the card busy, a film being cut or another page, and is over; more points come after it) */
    if (this.beat.half) { this.beat.half = false; this.bold = now; this.poor = 0; return; }
    if (this.px > this.fit[1] && PACE.scale < 1) this.px = Math.max(this.fit[1], this.px - 2); else if (!this.choice && i < ORDER.indexOf(this.fit[2])) this.name = ORDER[i + 1]; else if (this.px > this.fit[3] && PACE.scale < 1) this.px--; else return; this.tried = now; this.make(); this.keep();
  }
  /** After every picture. `t`: the time the browser gave with it; `calm`: nobody talks, the first flight is over; `busy`: pictures are being made smaller between two of the game's (squeeze.ts), which goes on for minutes and costs a little: more is tried later then; `page`: how long the page's own thread worked at it (ms);
   *  `wait`: how long after `t` the page came to it at all; `making`: something is being fetched or made meanwhile. */
  frame(t: number, calm: boolean, busy = false, page = 0, wait = 0, making = false) {
    this.points(); const d = t - this.was; this.was = t; if (d > 600 || d <= 0 || document.hidden) { this.good = 0; this.fresh(t, 1200); return; } if (t < this.quiet || this.fixed) return;
    this.n++; this.span += d; this.page += page; const own = wait > this.beat.ms * 0.3 || this.long; this.long = page > this.beat.ms * 0.95 || wait > this.beat.ms * 0.3; if (d > this.beat.ms * 1.3) { if (own) this.mine++; else this.late++; }
    if (this.beat.rest) { // a Mac's chip that is held down: forty-odd pictures a second from one moment to the next, and it stays so. Two seconds of it, and it gets its long break (what is new to the card comes and goes; and where another program keeps the Mac busy, pictures come late, too, but the chip is through with each in good time)
      const H = this.held; H.n++; H.span += d; if (d > this.beat.ms * 1.3) { if (own) H.mine++; else H.late++; } if (H.done) { H.asked++; if (!H.done()) H.slow++; } H.done = H.bad ? this.beat.through() : null;
      if (H.span > 700) { const m = H.span / H.n / this.beat.ms, late = m > 1.2 && m < 2.6 && H.late > H.n * 0.25 && H.mine < H.n * 0.2; H.bad = late ? H.bad + 1 : 0; H.n = H.late = H.mine = H.span = 0; if (H.bad > 2) { const slow = H.slow > H.asked * 0.7; H.bad = H.slow = H.asked = 0; H.done = null; if (slow && this.beat.relieve(t)) { this.good = 0; this.fresh(t, 1200); return; } } else if (!late) H.slow = H.asked = 0; }
    }
    // (whose fault is a late picture? Where the page came to it late, or had worked too long at the one before, it is the page's own thread: something was being made. Fewer points would not help there, and it passes.
    //  And one long picture is a hitch, not a load: only where several come late is there too much to draw. While a place is still being made that takes a longer look: the card is busy with new things then, too)
    if (this.span < (making ? 2600 : 900) || this.n < 14) return; const share = this.late / this.n, mean = this.span / this.n / this.beat.ms, heavy = this.mine / this.n > 0.2 && this.page / this.n > this.beat.ms * 0.8;
    if ((share > (making ? 0.3 : 0.07) && this.late > 3) || (heavy && !making)) {
      // (a hitch, something that is looked at for the first time, makes a dozen late and is over: only what is bad twice in a row is too much. While it isn't clear yet it isn't good either)
      if (++this.bad < (this.beat.rest && this.held.bad ? 4 : 2) /* (a Mac's chip may be held down: that is looked into first, or it would draw less and less and at last half as often, for as long as one plays) */) { this.good = 0; this.fresh(t, 0); return; }
      const k = mean > 1.9 ? 4 : mean > 1.45 ? 3 : mean > 1.2 ? 2 : 1; this.bad = 0; this.down(k, t); this.fresh(t, 700); return; } this.bad = 0;
    const half = this.beat.half; /* (at half the beat a single hitch among so few pictures says nothing, nor does what is being made) */ this.good = (share < 0.03 || (half && this.late < 2)) && !making ? this.good + this.span / 1000 : half && making ? this.good : Math.max(0, this.good - 2);
    this.fresh(t, 0); if (this.good > (half ? this.again : this.wait * (busy ? 1.5 : 1) * (this.px > this.fit[1] ? 0.5 : 1)) /* (back to what suits this machine: soon) */ && calm) { this.up(t); this.fresh(t, 700); }
  }
  /** Picture points for a point of the page. */
  get ratio() { return Math.min(window.devicePixelRatio || 1, PACE.ratio); }
}
