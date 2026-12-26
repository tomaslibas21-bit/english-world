// What one sees where a room isn't ready although one goes into it (a slow line, a jump from the list of tasks): the small picture of that place, soft, and a
// line that moves, instead of the dark. It comes after more than half a second: whoever hardly has to wait never sees it.
import PLACES from "./places.json";

const CSS = `
.real-pause { position: absolute; inset: 0; overflow: hidden; pointer-events: none; background: #0b0907; opacity: 0; transition: opacity .4s ease; }
.real-pause.door { position: fixed; z-index: 41; }
.real-pause.on { opacity: 1; }
.real-pause img { position: absolute; left: -48px; top: -48px; width: calc(100% + 96px); height: calc(100% + 96px); max-width: none; object-fit: cover; filter: blur(16px) brightness(.6); }
.real-pause u { position: absolute; left: 50%; bottom: 24%; width: 150px; height: 3px; margin-left: -75px; border-radius: 3px; overflow: hidden; background: rgba(255, 255, 255, .24); }
.real-pause u::after { content: ""; position: absolute; inset: 0 62% 0 0; border-radius: 3px; background: #fff; animation: real-pause 1.4s ease-in-out infinite alternate; }
@keyframes real-pause { to { transform: translateX(163%); } }
@media (prefers-reduced-motion: reduce) { .real-pause u::after { animation-duration: 6s; } }`;
let seen = -1e9; /* (when a door's one went: what follows it at once goes on where it was) */ const all = new Set<HTMLElement>(), off = (el: HTMLElement, after = 0) => { window.setTimeout(() => el.classList.remove("on"), after); window.setTimeout(() => { el.remove(); all.delete(el); }, after + 500); };

export class Pause {
  private el: HTMLElement | null = null; private since = 0; private place?: string; private waits = false;
  /** `at`: where the look's files are. */
  constructor(private readonly canvas: HTMLElement, private readonly at: string) {}
  private show(place: string, door: boolean) {
    if (!document.getElementById("real-pause-style")) { const s = document.createElement("style"); s.id = "real-pause-style"; s.textContent = CSS; document.head.append(s); }
    const el = document.createElement("div"); el.className = "real-pause" + (door ? " door" : ""); el.setAttribute("aria-hidden", "true"); if ((PLACES as string[]).includes(place)) { const i = document.createElement("img"); i.alt = ""; i.src = `${this.at}places/${place}.webp`; el.append(i); }
    el.append(document.createElement("u")); all.add(el); if (door) document.body.append(el); else this.canvas.after(el); void el.offsetWidth; el.classList.add("on"); return el;
  }
  /** Before the game's own dark behind a door, for as long as it is `dark` or until the function this gives back is called. */
  door(place: string, dark: () => boolean) {
    const from = performance.now(); let el: HTMLElement | null = null; const end = () => { clearInterval(often); if (el) { seen = performance.now(); off(el, 160); } el = null; };
    const often = window.setInterval(() => { if (!dark()) end(); else if (!el && performance.now() - from > 500) el = this.show(place, true); }, 80); return end;
  }
  /** Count the whole wait, even when pictures come seconds apart. Once the game draws its own room, keep it in sight. */
  wait(place: string) {
    const now = performance.now(), on = now - seen < 1000;
    if (place !== this.place) { this.over(); this.place = place; this.since = now; }
    this.waits = true;
    if (now - this.since >= 20000) { if (this.el) off(this.el); this.el = null; return false; }
    if (!this.el && (on || now - this.since >= 750)) { this.el = this.show(place, false); if (on) this.el.style.transition = "opacity 0s"; requestAnimationFrame(() => this.el?.style.removeProperty("transition")); }
    return true;
  }
  /** Before every picture: if the last one could be drawn, the waiting is over. */
  turn() { if (!this.waits) this.over(); this.waits = false; }
  private over() { this.place = undefined; if (this.el) off(this.el); this.el = null; }
  dispose() { this.el = null; for (const el of all) el.remove(); all.clear(); }
}
