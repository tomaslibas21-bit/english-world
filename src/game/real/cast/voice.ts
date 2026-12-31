// What the game knows of a line while somebody says it, for their lips (lips.ts) and for whoever listens (attend.ts): its words, the voice's own curves as
// soon as the game has worked them out, where the voice is just now; and in the learner's turn, whether words come in and whether they were understood.
import { useStore } from "../../../state/store";
import { audio } from "../../audio";
import type { Speech } from "../person";
import type { Turn } from "./attend";
import { lips } from "./lips";

/** Somebody of the game, as far as it is needed here: whether they speak, how far their mouth is open and how round. */
export interface Speaks { talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null }
/** (audio.ts keeps these for itself; if one day they are called something else, the lips follow the words alone) */
interface Clips { clip?: { el?: HTMLAudioElement; key: string; envelopeKey?: string; done: boolean; position?: () => number } | null; envelopes?: Map<string, Float32Array | null>; vowels?: Map<string, Float32Array> }

/** Is a voice to be heard just now: a recording, or the device's own voice where there is none? */
export const heard = () => { const k = (audio as unknown as Clips).clip; return (!!k && !k.done && (k.position?.() ?? k.el?.currentTime ?? 0) > 0) || (typeof speechSynthesis !== "undefined" && speechSynthesis.speaking); };

export class Voice {
  private f = [0, 1, 2, 3, 4].map(() => new Float32Array(1)); /** no words known: the mouth as far as the voice is loud */ private plain: Speech = { rate: 0, n: 1, open: this.f[0], wide: this.f[1], round: this.f[2], teeth: this.f[3], loud: this.f[4] };
  private at = 0; private line = -1; private t = 0; private text = ""; private total = 0; readonly clock = () => this.at;
  /** What they say now (null: nothing); another one as soon as more is known of it. `id`: who they are in the talk. (In a talk the game's people act by themselves and no longer say that they speak: there it is whose line it is and whether a voice is to be heard.) */
  read(dt: number, who: Speaks | undefined, id?: string): Speech | null {
    if (!((who?.talking ?? 0) > 0)) { const c = useStore.getState().conv; if (!id || !c.active || c.speaking === null || c.npcId !== id || !heard()) { this.line = -1; return null; } }
    const w = who?.mouthOpen ?? 0, q = who?.vowel?.() ?? 0.4, [open, wide, round, teeth, loud] = this.f; open[0] = w * 0.95; loud[0] = w; round[0] = w * q * 0.8; wide[0] = w * (1 - q) * 0.7; teeth[0] = w * (1 - q) * 0.35;
    const c = useStore.getState().conv; if (!c.active || c.speaking === null) { this.line = -1; return this.plain; }
    if (c.speaking !== this.line) { this.line = c.speaking; this.t = 0; this.text = c.transcript.find((l) => l.id === c.speaking)?.sentence?.say ?? ""; this.total = Math.max(1.1, this.text.length * 0.068) / (c.slowMode ? 0.82 : 1); } if (!this.text) return this.plain;
    this.t += dt; const A = audio as unknown as Clips, clip = A.clip && !A.clip.done ? A.clip : null;
    if (clip) { const at = clip.position?.() ?? clip.el?.currentTime ?? 0, key = clip.envelopeKey ?? clip.key, own = A.envelopes?.get(key); this.at = Number.isFinite(at) ? at : 0; if (own?.length) return lips(this.text, { loud: own, dark: A.vowels?.get(key) }, 0, key); const d = clip.el?.duration; if (d && Number.isFinite(d)) this.total = d; } else this.at = this.t;
    return lips(this.text, null, this.total);
  }
}
/** Reads off the game whose turn it is and what comes in. */
export class Turns {
  private words = ""; private since = 9; private run = -1; private you = -1; private misses = 0; private T: Turn = { yours: false, hears: false, quiet: 0, got: 99, lost: 99, asked: false };
  read(dt: number, says: boolean): Turn {
    const c = useStore.getState().conv, T = this.T, last = c.transcript.findLast((l) => l.who === "you"); if (c.run !== this.run) { this.run = c.run; this.words = ""; this.since = 9; this.you = last?.id ?? -1; this.misses = c.misses; T.quiet = 0; T.got = T.lost = 99; }
    const on = c.active && c.phase === "you", said = on && c.mic.status === "listening" ? c.mic.heard : ""; this.since = said && said !== this.words ? 0 : this.since + dt; this.words = said; T.got += dt; T.lost += dt;
    if (last && last.id > this.you) { this.you = last.id; if (last.understood) T.got = 0; } if (c.misses > this.misses) T.lost = 0; this.misses = c.misses;
    T.yours = on && !says && !c.introOpen; T.hears = T.yours && !!said && this.since < 0.9; T.quiet = says || T.hears ? 0 : T.quiet + dt; if (says) T.asked = /\?\s*$/.test(c.transcript.find((l) => l.id === c.speaking)?.sentence?.say ?? ""); return T;
  }
}
