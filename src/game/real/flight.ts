// The first visit's flight as a film (computers only). It begins once the town stands behind the title page's pictures (`begin`), and then nothing holds it up any more. The browser does play it beside the page, but not
// beside the graphics card: that makes its own code for some three hundred programs on a first visit, and shows nothing at all while it is at one of them. A film begun at once showed 422 of its 1155 pictures, with stops of up to three seconds.
// It is the look's own flight (arrival.ts), drawn picture by picture with all the time in the world, with what one hears on the way (tools/real/flight-film.mjs). So its second is the flight's second, and the game's words over it stay the same.
// Where there is none, or it isn't here in time, or the browser can't play it smoothly, one flies live, as phones always do.
import { audio } from "../audio";
import { fetchFile } from "./line";

const KIND = 'video/webm; codecs="vp09.00.50.08, opus"', SIZE = { width: 2560, height: 1440, bitrate: 8e6, framerate: 60 };
async function plays() {
  if (typeof document === "undefined" || document.createElement("video").canPlayType(KIND) !== "probably") return false;
  try { const q = await navigator.mediaCapabilities.decodingInfo({ type: "file", video: { contentType: 'video/webm; codecs="vp09.00.50.08"', ...SIZE } }); return q.supported && q.smooth; } catch { return true; }
}
let asked: Promise<string | null> | null = null;
/** Fetches it (behind the title page, on a first visit). Its address, or null: there is none. */
export const askFlight = (at: string): Promise<string | null> => (asked ??= (async () => {
  if (matchMedia("(pointer: coarse)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData || !(await plays())) return null;
  const r = await fetchFile(`${at}flight.webm`); if (!r.ok) return null; const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 4); /* (a server without the file may send its first page instead) */ if (h[0] !== 0x1a || h[1] !== 0x45 || h[2] !== 0xdf || h[3] !== 0xa3) return null;
  return URL.createObjectURL(new Blob([b], { type: "video/webm" }));
})().catch(() => null));

export class FlightFilm {
  readonly el = document.createElement("video"); /** it could begin at once */ there = false; /** it has begun (and may be over) */ on = false; /** settles when it is over, or has been cut short */ readonly over: Promise<void>;
  private end = () => {}; private gone = false; private watch = 0; private last = -1; private still = 0; private asked: Promise<boolean> | null = null;
  constructor(address: Promise<string | null>) {
    const v = this.el, root = document.documentElement; v.className = "real-flight"; v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .7s ease"; v.playsInline = true; v.preload = "auto"; v.disablePictureInPicture = true; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; this.over = new Promise((ok) => (this.end = () => { root.classList.remove("real-film"); ok(); }));
    v.addEventListener("ended", () => this.end()); v.addEventListener("error", () => (this.on ? this.end() : this.cancel()));
    /* (a first moment of it at once, unheard and unseen, while the click still counts: some browsers let it sound later only then, and its first picture is ready) */
    void address.then(async (u) => { if (!u || this.gone) return; v.src = u; v.volume = 0; if (!(await this.play()) || this.gone) return; v.pause(); v.currentTime = 0; this.there = true; });
  }
  /** Plays, with its sound where the browser lets it. */
  private async play() { const v = this.el; try { await v.play(); return true; } catch { if (this.gone) return false; v.muted = true; try { await v.play(); return true; } catch { this.cancel(); return false; } } }
  /** Everything is ready behind it: it begins. False: there is none (yet), one flies live. */
  begin(): Promise<boolean> {
    return (this.asked ??= (async () => {
      if (this.gone || !this.there) { this.cancel(); return false; } const v = this.el; /* (whoever looks at another tab meanwhile sees it from its beginning) */ while (document.hidden) await new Promise((ok) => document.addEventListener("visibilitychange", ok, { once: true })); if (this.gone) return false; v.volume = Math.min(1, Math.max(0, audio.volume * audio.sounds)); if (v.volume === 0) v.muted = true; if (!(await this.play()) || this.gone) return false;
      await new Promise<void>((ok) => { const go = () => { ok(); if (this.gone || this.on || late) return; this.on = true; v.style.opacity = "1"; document.documentElement.classList.add("real-film"); /* (veil.ts: no line that grows, and one may cut it short) */ }; let late = false; if (!v.requestVideoFrameCallback) return go(); v.requestVideoFrameCallback(go); setTimeout(() => { late = !this.on; ok(); }, 5000); });
      if (!this.on) { this.cancel(); return false; }
      /* (never for good: if it stands still while somebody looks at it, it is over) */ this.watch = window.setInterval(() => { if (document.hidden || v.ended) return; if (v.currentTime !== this.last) { this.last = v.currentTime; this.still = 0; } else if (++this.still > 7) { clearInterval(this.watch); this.end(); } }, 1000); return true;
    })());
  }
  /** The flight's second. */
  get t() { return this.el.currentTime; }
  /** The town is ready and the film isn't there: one flies live. */
  cancel() { if (this.on) return; this.dispose(); this.end(); }
  /** Enough of it: the picture stands, its sound goes. */
  skip() { if (!this.on || this.gone) return; const v = this.el, from = v.volume; v.pause(); v.volume = from; this.end(); }
  dispose() { if (this.gone) return; this.gone = true; clearInterval(this.watch); if (this.on) this.end(); this.el.pause(); this.el.removeAttribute("src"); this.el.load(); this.el.remove(); }
}
