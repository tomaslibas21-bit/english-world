// The first visit's flight as a film (computers only). It begins the moment one starts, and the town is put up behind it: whatever that work costs, the film doesn't stutter, because the browser plays it beside the page.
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
  readonly el = document.createElement("video"); /** it has begun (and may be over) */ on = false; /** settles when it is over, or has been cut short */ readonly over: Promise<void>;
  private end = () => {}; private gone = false; private watch = 0; private last = -1; private still = 0;
  constructor(address: Promise<string | null>) {
    const v = this.el, root = document.documentElement; v.className = "real-flight"; v.style.cssText = "position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .7s ease"; v.playsInline = true; v.preload = "auto"; v.disablePictureInPicture = true; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; this.over = new Promise((ok) => (this.end = () => { root.classList.remove("real-film"); ok(); }));
    v.addEventListener("ended", () => this.end()); v.addEventListener("error", () => (this.on ? this.end() : this.cancel()));
    void address.then(async (u) => { if (!u || this.gone) return; v.src = u; v.volume = Math.min(1, Math.max(0, audio.volume * audio.sounds)); v.muted = v.volume === 0; try { await v.play(); } catch { if (this.gone) return; v.muted = true; try { await v.play(); } catch { this.cancel(); return; } } if (this.gone) return; const go = () => { if (this.gone || this.on) return; this.on = true; v.style.opacity = "1"; root.classList.add("real-film"); /* (veil.ts: no line that grows, and one may cut it short) */ }; if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(go); else go();
      /* (never for good: if it stands still while somebody looks at it, it is over) */ this.watch = window.setInterval(() => { if (document.hidden || v.ended) return; if (v.currentTime !== this.last) { this.last = v.currentTime; this.still = 0; } else if (++this.still > 7) { clearInterval(this.watch); if (this.on) this.end(); else this.cancel(); } }, 1000); });
  }
  /** The flight's second. */
  get t() { return this.el.currentTime; }
  /** The town is ready and the film hasn't begun: one flies live. */
  cancel() { if (this.on) return; this.dispose(); this.end(); }
  /** Enough of it: the picture stands, its sound goes. */
  skip() { if (!this.on || this.gone) return; const v = this.el, from = v.volume; v.pause(); v.volume = from; this.end(); }
  dispose() { if (this.gone) return; this.gone = true; clearInterval(this.watch); if (this.on) this.end(); this.el.pause(); this.el.removeAttribute("src"); this.el.load(); this.el.remove(); }
}
