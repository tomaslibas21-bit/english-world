// Three steps of quality that nobody has to choose (computers only; phones have their own drawing): full, middle, light. What the machine says about itself decides where one begins, then the
// pace of the pictures: under 40 a second for five seconds one step down, over 58 for a minute (12 seconds, as long as it is below what suits the machine) one step up, and a step that was too much once is not tried again, so it never goes back and forth.
// Never in the middle of a talk. What goes first is what one misses least: finer shade, people and plants far away; the last thing is how many points the picture is drawn with. Settings show it in one line (ui/steps.ts).
import type * as THREE from "three";

export type Name = "full" | "middle" | "light";
interface Step { name: Name; /** how far away people, plants and small things are still drawn finely */ reach: number; /** the sun's fine shade, points wide */ sun: number; /** the shade of what moves */ moving: number; /** looks round a point for what is out of focus */ looks: number; /** looks round a point for the shade between things */ close: number; /** a person's own shade: this part of their single hairs */ hairs: number; /** picture points for a point of the page, at most */ ratio: number; /** the scene is drawn with this part of them each way and brought to full size at the end, its edges kept sharp (shaders/wide.ts) */ scale: number }
const FULL: Step = { name: "full", reach: 1, sun: 4096, moving: 2048, looks: 44, close: 12, hairs: 1, ratio: 1.75, scale: 1 };
/** From the lightest to the fullest. (The two lowest: the same light step, drawn with fewer points.) */
export const STEPS: Step[] = [
  { name: "light", reach: 0.6, sun: 2048, moving: 1024, looks: 20, close: 7, hairs: 0.4, ratio: 1.25, scale: 0.5 },
  { name: "light", reach: 0.6, sun: 2048, moving: 1024, looks: 20, close: 7, hairs: 0.4, ratio: 1.5, scale: 0.6 },
  { name: "light", reach: 0.6, sun: 2048, moving: 1024, looks: 20, close: 7, hairs: 0.4, ratio: 1.75, scale: 0.7 },
  { name: "middle", reach: 0.8, sun: 3072, moving: 1536, looks: 30, close: 9, hairs: 0.7, ratio: 1.75, scale: 0.84 }, FULL];
const TOP = STEPS.length - 1, AT: Record<Name, number> = { full: TOP, middle: TOP - 1, light: TOP - 2 }, KEEP = "puerto-colibri-picture";
/** How large the scene is drawn just now (points): what the page shows, or less. */
export const drawnSize = (r: THREE.WebGLRenderer, to: THREE.Vector2) => { r.getDrawingBufferSize(to); if (PACE.scale < 1) to.set(Math.max(2, Math.round(to.x * PACE.scale)), Math.max(2, Math.round(to.y * PACE.scale))); return to; };
/** What holds now: whoever draws asks here. (Phones and the sample pages: always full, their own numbers are small enough.) */
export const PACE: Step & { /** counts the changes */ n: number } = { ...FULL, n: 0 };

/** Where a machine begins, by what it says of itself. */
export function guess(card: string, memory: number, cores: number): number {
  const c = card.toLowerCase(); let k = TOP - 1;
  if (/swiftshader|llvmpipe|basic render|software/.test(c)) return TOP - 2;
  if (/apple (m\d|gpu)|\brtx\b|\bgtx 1[0-9]|\bgtx 9[5-8]|radeon (rx|pro)|\barc\b|geforce mx[2-5]|quadro|radeon.*\b[679]\d\d[ms]\b/.test(c)) k = TOP;
  else if (/\b(u?hd) graphics( [2-6]\d\d\d?)?\b|gma|radeon.*\b(r[2-7]|hd)\b|geforce (8|9|gt|[2-7]\d\dm)|mali|adreno|powervr/.test(c)) k = TOP - 2;
  if ((memory && memory <= 4) || (cores && cores <= 4)) k--; return Math.max(TOP - 2, k);
}
interface Kept { choice?: Name; step?: number; card?: string; /** when that step was reached (ms) */ when?: number }
const read = (): Kept => { try { return JSON.parse(localStorage.getItem(KEEP) ?? "{}") as Kept; } catch { return {}; } }, write = (k: Kept) => { try { localStorage.setItem(KEEP, JSON.stringify(k)); } catch { /* (no store: it begins anew each time) */ } };

export class Pace {
  /** what the learner has chosen, or null: by itself */ choice: Name | null; at: number; private top = TOP; private was = 0; private slow = 0; private easy = 0; private n = 0; private span = 0; private quiet = 0; private card: string; private went = 0; /** the step that suits this machine, by what it says of itself */ private fit = TOP;
  constructor(private r: THREE.WebGLRenderer) {
    const gl = r.getContext(), x = gl.getExtension("WEBGL_debug_renderer_info"); this.card = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); const asked = new URLSearchParams(location.search).get("picture"), k = read(), same = k.card === this.card;
    this.choice = asked && asked in AT ? (asked as Name) : k.choice && k.choice in AT ? k.choice : null; const nav = navigator as Navigator & { deviceMemory?: number };
    const g = (this.fit = guess(this.card, nav.deviceMemory ?? 0, nav.hardwareConcurrency ?? 0)), late = Date.now() - (k.when ?? 0) > 7200000; /* (a good computer that was busy with something else last time isn't a weak one: it begins one step lower at most, two if that was just now) */
    this.at = this.choice ? AT[this.choice] : same && k.step !== undefined && STEPS[k.step] ? Math.max(k.step, g - (late ? 1 : 2)) : g; this.set(this.at);
  }
  private set(k: number) { this.at = k; const n = PACE.n + 1; Object.assign(PACE, STEPS[k]); PACE.n = n; if ((window.devicePixelRatio || 1) >= 1.5) PACE.scale = Math.min(PACE.scale, k === TOP ? 0.87 : k === TOP - 1 ? 0.78 : 1); /* (on a screen with fine points nobody sees that they weren't all drawn, and the card has a quarter less to do) */ this.n = this.span = this.slow = this.easy = 0; this.quiet = performance.now() + 4000; }
  private keep() { write({ card: this.card, step: this.at, when: Date.now(), ...(this.choice ? { choice: this.choice } : {}) }); }
  /** The learner's own choice (null: by itself again). */
  choose(c: Name | null) { this.choice = c; this.went = 0; this.top = TOP; this.set(c ? AT[c] : this.at < AT.light ? AT.light : this.at); this.keep(); }
  /** After every picture. `calm`: nobody talks, the first flight is over. `busy`: pictures are being made smaller between two of the game's (squeeze.ts), which goes on for minutes: then only what is clearly too slow counts, and nothing goes up. */
  frame(now: number, calm: boolean, busy = false) {
    const d = now - this.was; this.was = now; if (!calm || d > 1000 || d <= 0 || document.hidden) { this.n = this.span = this.slow = this.easy = 0; if (d > 1000 || !calm || document.hidden) { this.quiet = Math.max(this.quiet, now + 2000); } return; } if (now < this.quiet || this.choice) return;
    this.n++; this.span += d; if (this.span < 1000) return; const fps = (this.n * 1000) / this.span; this.n = this.span = 0;
    this.slow = fps < (busy ? 36 : 40) ? this.slow + 1 : 0; this.easy = fps > 58 && !busy ? this.easy + 1 : 0;
    if (this.slow >= 5 && this.at > 0) { if (this.went && now - this.went < 180000) this.top = this.at - 1; /* (it was too much) */ this.set(this.at - 1); this.went = 0; this.keep(); }
    else if (this.easy >= (this.at < this.fit ? 12 : 60) && this.at < this.top) { this.set(this.at + 1); this.went = now; this.keep(); }
  }
  /** Picture points for a point of the page. */
  get ratio() { return Math.min(window.devicePixelRatio || 1, PACE.ratio); }
}
