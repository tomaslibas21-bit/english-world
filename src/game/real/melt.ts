// From the flight into the airport's hall as in a film: the flight's last picture stays before everything and melts into the hall's first one,
// instead of a black moment between them. (The game's own dark fade goes on underneath, unseen.)
export class Melt {
  private last: HTMLCanvasElement | null = null; private going = false; private start = 0; private end = 0;
  /** Keeps what has just been drawn on `c` (in the same moment: a canvas forgets). */
  keep(c: HTMLCanvasElement) {
    if (this.last) return; const k = document.createElement("canvas"), s = Math.min(1, 1600 / Math.max(c.width, c.height)); k.width = Math.round(c.width * s); k.height = Math.round(c.height * s); const g = k.getContext("2d"); if (!g) return; g.drawImage(c, 0, 0, k.width, k.height);
    k.setAttribute("aria-hidden", "true"); k.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:41;pointer-events:none;transition:opacity .9s ease"; document.body.append(k); this.last = k; this.going = false; this.start = window.setTimeout(() => { if (this.last === k) this.go(); }, 9000); // (never for good)
  }
  /** The next place is drawn: gives way to it, once the game's own fade is out of the way. */
  go(quick = false) { const k = this.last; if (!k || this.going) return; this.going = true; if (quick) k.style.transitionDuration = ".26s"; clearTimeout(this.start); this.start = window.setTimeout(() => (k.style.opacity = "0"), quick ? 0 : 420); this.end = window.setTimeout(() => this.dispose(), quick ? 340 : 1500); }
  dispose() { clearTimeout(this.start); clearTimeout(this.end); this.last?.remove(); this.last = null; }
}
