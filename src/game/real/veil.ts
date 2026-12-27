// What one sees while the realistic look is being made ready: pictures of the town that drift and change, a line that grows, and
// then the town itself behind them. The browser moves them by itself (only `transform` and `opacity`), so they stay smooth while
// the script builds the town. The pictures: public/real/veil/ (made by tools/real/veil.mjs), upright ones for phones held so.

import { L } from "../../ui/i18n";
import { useStore } from "../../state/store";
export { standstill } from "./line";
export { FlightFilm, askFlight } from "./flight";
export { takeFilm } from "./ui/pictures";
import type { FlightFilm } from "./flight";
import { Pictures, pictureAt, takePictures, type Picture } from "./ui/pictures";

const PICTURES: Picture[] = ["sea", "square", "avenue", "cafe"];
const CSS = `
.real-veil { position: absolute; inset: 0; z-index: 2; overflow: hidden; background: linear-gradient(180deg, #11434d, #0a1b21); transition: opacity 1.2s ease; }
.real-veil.gone { opacity: 0; pointer-events: none; }
.real-veil::after { content: ""; position: absolute; inset: 0; background: linear-gradient(to top, rgba(8, 18, 24, .66), rgba(8, 18, 24, .12) 36%, rgba(8, 18, 24, 0) 58%); }
.real-veil b { position: absolute; z-index: 1; left: 0; right: 0; bottom: calc(74px + env(safe-area-inset-bottom)); text-align: center; color: #fff; font: 600 clamp(2.3em, 6vw, 3.6em)/1.1 var(--en, Georgia, serif); text-shadow: 0 2px 14px rgba(0, 0, 0, .5); }
.real-veil u { position: absolute; z-index: 1; left: 50%; bottom: calc(44px + env(safe-area-inset-bottom)); width: 190px; height: 3px; margin-left: -95px; border-radius: 3px; overflow: hidden; background: rgba(255, 255, 255, .28); }
.real-veil u s { position: absolute; inset: 0; border-radius: 3px; background: #fff; transform: scaleX(.03); transform-origin: 0 50%; transition: transform 1.6s cubic-bezier(.2, .7, .3, 1); }
.real-veil [role="status"] { position: absolute; z-index: 1; bottom: calc(8px + env(safe-area-inset-bottom)); left: 50%; transform: translateX(-50%); width: max-content; max-width: 94%; text-align: center; background: #081218cf; color: white; padding: 2px 12px; border-radius: 12px; font-size: min(1.1em, 26px); line-height: 1.15; font-weight: 600; }
.real-veil.gone [role="status"] { display: none; }
.real-veil.arriving b { display: none; }
.real-look .hud, .real-look .tag-layer, .real-look .flight-skip { transition: opacity .8s ease; }
.real-look .flight-words { transition: opacity 1.6s ease; }
/* The buttons have pointer-events of their own. Keep them out of the tab order and out from under a finger. */
.real-wait .hud:not([data-pad-scope="flight"]), .real-wait .tag-layer, .real-wait .flight-skip { visibility: hidden; opacity: 0 !important; pointer-events: none !important; transition: none !important; }
.real-wait .flight { pointer-events: none; interactivity: inert; } /* (one shade over the pictures is enough, the line and its words lie above it) */ .real-wait:not(.real-film) .flight { background: none; }
.real-far .flight-words { opacity: 0; }
/* The first flight as a film: over the waiting pictures, and one may cut it short. */
.real-film .real-veil::after, .real-film .real-veil u, .real-film .real-veil [role="status"] { opacity: 0; }
.real-film.real-wait .flight-skip { visibility: visible; opacity: .8 !important; pointer-events: auto !important; }
.real-film.real-wait .flight { pointer-events: auto; interactivity: auto; }`;

export class Veil {
  private el = document.createElement("div"); private line = document.createElement("s"); private timer = 0; private creep = 0; private at = 0; private pictures: Pictures; private last = false; /** the first picture is there (or won't come) */ readonly ready: Promise<void>;
  /** `at`: where the look's files are; `name`: the town's; `arriving`: the first visit's flight follows, the game says its own words over it; `film`: it comes as a film, and this is its frame. */
  constructor(host: HTMLElement, at: string, name: string, private arriving: boolean, private film?: FlightFilm) {
    const root = document.documentElement; root.classList.add("real-look", "real-wait"); if (!document.getElementById("real-veil-style")) { const style = document.createElement("style"); style.id = "real-veil-style"; style.textContent = CSS; document.head.append(style); } this.el.className = `real-veil${arriving ? " arriving" : ""}`;
    // (the title page's pictures go on here; without one, as after a lost context, some of their own: a phone gets two)
    const own = takePictures(), woman = () => useStore.getState().progress.profile?.gender === "f", first = arriving ? 0 : Math.floor(Math.random() * PICTURES.length), order = PICTURES.map((_, i) => PICTURES[(first + i) % PICTURES.length]).slice(0, matchMedia("(pointer: coarse)").matches ? 2 : 4); this.pictures = own ?? new Pictures(order.map((p) => () => pictureAt(at, p, woman())), 5.2); this.ready = this.pictures.ready; if (own) this.step(0.09); this.el.append(this.pictures.el);
    if (film) this.el.append(film.el); const b = document.createElement("b"), u = document.createElement("u"); b.textContent = name; u.append(this.line); this.el.append(b, u);
    const status = document.createElement("span"); status.setAttribute("role", "status"); status.textContent = L("Įkeliama…"); this.el.append(status); host.append(this.el);
    /* (between two steps of it, too, the line grows a little every second; and whoever waits longer the first time is told why) */ let n = 0; this.creep = window.setInterval(() => { if (this.film?.on) return; this.draw(this.at + (0.9 - this.at) * 0.035); if (++n === 7 && arriving) status.textContent = L("Pirmą kartą tai trunka kiek ilgiau…"); }, 1000);
  }
  /** How far it is (0 to 1). */
  step(k: number) { if (k >= 0.6 && this.arriving && !this.last && !this.film?.on) { this.last = true; this.pictures.home(); } this.draw(k); }
  private draw(k: number) { if (k <= this.at) return; this.at = k; this.line.style.transform = `scaleX(${Math.max(0.03, Math.min(1, k))})`; }
  /** The town is ready: gives way to it. */
  lift() { clearInterval(this.creep); document.documentElement.classList.remove("real-wait"); delete document.documentElement.dataset.title; this.el.classList.add("gone"); this.timer = window.setTimeout(() => this.dispose(), 1400); }
  dispose() { clearTimeout(this.timer); clearInterval(this.creep); this.film?.dispose(); this.pictures.dispose(); this.el.remove(); }
}
