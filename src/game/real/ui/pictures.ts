// Pictures of the town that drift slowly and change into one another: behind the title page, and while the town is being built.
// The browser moves them by itself (`transform`, `opacity`, Element.animate), so they stay smooth while the script is busy; and they go on where they
// are when the whole of them is put elsewhere on the page (from the title page into the veil: ../veil.ts).
import type { FlightFilm } from "../flight";

export type Picture = "sea" | "square" | "avenue" | "cafe";
const EACH = 8.5, CROSS = 1.5, DRIFT: [string, string][] = [["scale(1.03) translate3d(-1.2%, .6%, 0)", "scale(1.14) translate3d(1.6%, -.8%, 0)"], ["scale(1.14) translate3d(1.8%, 0, 0)", "scale(1.04) translate3d(-1.4%, 0, 0)"], ["scale(1.03)", "scale(1.15) translate3d(0, -1.2%, 0)"], ["scale(1.13) translate3d(-1.6%, -.6%, 0)", "scale(1.04) translate3d(1.2%, .4%, 0)"]];
export const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export class Pictures {
  readonly el = document.createElement("div"); /** the first one is there (or won't come) */ readonly ready: Promise<void>; private n = 0; private loading = false; private timer = 0; private gone = false;
  /** `urls`: one after the other, round and round; a function is asked each time (whoever has chosen who they are is seen in the picture). */
  constructor(private urls: (string | (() => string))[], private each = EACH) { this.el.className = "film-pictures"; this.el.style.cssText = "position:absolute;inset:0;overflow:hidden"; this.el.setAttribute("aria-hidden", "true"); let ok = () => {}; this.ready = new Promise((r) => (ok = r)); setTimeout(ok, 1800); void this.next().then(ok); }
  /** More of them from now on. */
  more(urls: (string | (() => string))[]) { this.urls = [...this.urls, ...urls]; if (this.n && !this.timer && !this.loading) this.wait(0.4); }
  /** The first one once more, and no other after it: where the flight begins (it comes to rest just as large as the flight sees it). */
  home() { if (this.urls.length < 2 && this.n === 1) return; clearTimeout(this.timer); const u = this.urls[0]; this.urls = [u]; void this.next(true); }
  private wait(s: number) { this.timer = window.setTimeout(() => { this.timer = 0; void this.next(); }, s * 1000); }
  private async next(rest = false): Promise<void> {
    this.loading = true; const i = this.n++, u = this.urls[i % this.urls.length], url = typeof u === "string" ? u : u(), im = document.createElement("div"), one = (src: string) => { const q = new Image(); q.decoding = "async"; q.alt = ""; q.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover"; q.src = src; return q; }, small = one(url); im.style.cssText = "position:absolute;inset:0;will-change:transform,opacity"; im.append(small); const ok = await small.decode().then(() => true, () => false); if (this.gone || i + 1 !== this.n) return; this.loading = false;
    // (a large screen gets the same picture once more, sharp: it comes over the first one as soon as it is there)
    const fine = ok && sharp(url); if (fine) { const q = one(fine); q.style.opacity = "0"; q.style.transition = "opacity .4s"; void q.decode().then(() => { if (this.gone || !im.isConnected) return; im.append(q); void q.offsetWidth; q.style.opacity = "1"; }, () => {}); }
    if (ok) { const before = [...this.el.children], [a, b] = DRIFT[i % DRIFT.length]; this.el.append(im); if (!still()) im.animate(rest ? [{ transform: "scale(1.05)" }, { transform: "none" }] : [{ transform: a }, { transform: b }], { duration: rest ? 3500 : (this.each * 2.6 + CROSS) * 1000, fill: "both", easing: rest ? "ease-out" : "linear" }); /* (much longer than it is seen: it never stands still, however long the next one takes) */ im.animate([{ opacity: 0 }, { opacity: 1 }], { duration: (i ? CROSS : 0.7) * 1000, fill: "both", easing: "ease-in-out" }).finished.then(() => before.forEach((q) => q.remove()), () => {}); }
    if (this.urls.length > 1) this.wait(ok ? this.each : 2);
  }
  dispose() { this.gone = true; clearTimeout(this.timer); this.el.remove(); }
}
/** The pictures' files: wide ones, or upright ones (`-s`). */
export const pictureAt = (at: string, p: Picture, woman = false) => `${at}veil/${p}${p === "avenue" && woman ? "-w" : ""}${innerHeight > innerWidth ? "-s" : ""}.webp`;
/** The same picture for a screen that shows more points than the usual one has (`-l`, 2560 wide), or nothing. */
const sharp = (url: string) => { const c = (navigator as { connection?: { saveData?: boolean } }).connection; return /-s\.webp$/.test(url) || innerWidth * devicePixelRatio < 1800 || c?.saveData ? null : url.replace(/\.webp$/, "-l.webp"); };
/** The title page's pictures, and the first flight that has begun over them, as long as nobody has taken them over. */
export const title: { pictures: Pictures | null; film: FlightFilm | null } = { pictures: null, film: null };
export const takeFilm = () => { const f = title.film; title.film = null; return f; };
export const takePictures = () => { const p = title.pictures; title.pictures = null; return p; };
