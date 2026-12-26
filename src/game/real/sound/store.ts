// The sounds that are ready to be played. Asked for by name, they are worked out once, one after the other, beside the page
// (worker.ts); where there is no worker, on the page itself with pauses between them.
import type { Take } from "./dsp";

export interface Ready { bufs: AudioBuffer[]; peaks: number[]; loop: boolean; last: number }
export class Store {
  private stop?: () => void; private have = new Map<string, Ready | null>(); private line: string[] = []; private busy = false; private w: Worker | null = null; private gone = false; /** bytes held */ size = 0; private idle: ReturnType<typeof setTimeout> | undefined; private none = typeof Worker === "undefined";
  constructor(private thrift: boolean, private make?: (name: string) => Take[]) {}
  /** They will be wanted: the first ones first. */
  want(...names: string[]) { if (this.gone) return; for (const n of names) if (!this.have.has(n)) { this.have.set(n, null); this.line.push(n); } if (!this.busy && this.line.length) void this.next(); }
  /** A change of place: do these next, even with the outside world still waiting. */
  first(...names: string[]) {
    this.want(...names);
    for (let i = names.length - 1; i >= 0; i--) {
      const j = this.line.indexOf(names[i]);
      if (j > 0) this.line.unshift(...this.line.splice(j, 1));
    }
  }
  /** They are not needed for a while: their memory goes back. */
  drop(...names: string[]) { for (const n of names) { const q = this.have.get(n); if (q) this.size -= q.bufs.reduce((s, b) => s + b.length * b.numberOfChannels * 4, 0); this.have.delete(n); this.line = this.line.filter((l) => l !== n); } }
  get(name: string): Ready | null { return this.have.get(name) ?? null; }
  /** Everything asked for so far is there. */
  get done() { return !this.busy && !this.line.length; }
  private async next() {
    this.busy = true; clearTimeout(this.idle);
    while (this.line.length && !this.gone) { const n = this.line.shift()!; try {
        const T = await this.work(n);
        if (this.gone || !this.have.has(n) || this.line.includes(n)) continue;
        if (!T.length) { this.have.delete(n); continue; }
        const bufs = T.map((t) => { const b = new AudioBuffer({ length: t.ch[0].length, numberOfChannels: t.ch.length, sampleRate: t.rate }); t.ch.forEach((c, i) => b.copyToChannel(c as Float32Array<ArrayBuffer>, i)); return b; }); this.size += T.reduce((s, t) => s + t.ch.length * t.ch[0].length * 4, 0); this.have.set(n, { bufs, peaks: T.map((t) => t.peak ?? 0), loop: !!T[0].loop, last: -1 });
      } catch (e) { if (!this.line.includes(n)) this.have.delete(n); console.warn("sound", n, e); }
    }
    this.busy = false; if (this.gone) return; this.idle = setTimeout(() => { this.w?.terminate(); this.w = null; }, 20000);
  }
  private async work(name: string): Promise<Take[]> {
    if (this.make) return this.make(name);
    if (!this.none) try { const w = (this.w ??= new Worker(new URL("./worker.ts", import.meta.url), { type: "module" })); return await new Promise<Take[]>((ok, no) => { const timer = setTimeout(() => no(new Error("sound worker timeout")), 15000);
      this.stop = () => { clearTimeout(timer); w.onmessage = w.onerror = w.onmessageerror = null; ok([]); };
      w.onmessage = (e: MessageEvent<{ takes: Take[] }>) => ok(e.data.takes); w.onerror = w.onmessageerror = no; w.postMessage({ name, thrift: this.thrift });
    }); } catch { this.none = true; this.w?.terminate(); this.w = null; } finally { this.stop?.(); this.stop = undefined; }
    const m = await import("./bank"); if (this.thrift && !slim) { slim = true; m.thrifty(); } await new Promise((ok) => setTimeout(ok, 40)); return m.make(name);
  }
  dispose() { this.gone = true; this.stop?.(); this.size = 0; this.busy = false; clearTimeout(this.idle); this.w?.terminate(); this.w = null; this.have.clear(); this.line.length = 0; }
}
let slim = false;
