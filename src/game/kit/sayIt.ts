import { createSpeechAttempt, hasNegation, speechSupported, type Verdict } from "../../convo/speech";
import { useStore } from "../../state/store";
import { audio } from "../audio";

import type { SayItTarget } from "./sayItWords";
export { sayItWords, type SayItTarget } from "./sayItWords";

type SayItFeedback = "hit" | "miss" | "denied" | "nothing" | "error";
type SayItStatus = "idle" | "listening" | "credited" | SayItFeedback;

export class SayItCue {
  private status: SayItStatus = "idle";
  private listeners = new Set<() => void>();
  private attempt?: ReturnType<typeof createSpeechAttempt>;
  private feedback?: ReturnType<typeof setTimeout>;
  private closed = false;
  private credited = false;

  constructor(private target: SayItTarget, private award: () => void) {}

  getSnapshot = () => this.status;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };

  private set(status: SayItStatus) {
    this.status = status;
    this.listeners.forEach((listener) => listener());
  }

  cancel = () => {
    this.attempt?.dispose();
    this.attempt = undefined;
    if (this.status === "listening") this.set("idle");
  };

  close() {
    this.closed = true;
    this.cancel();
    clearTimeout(this.feedback);
  }

  toggle = () => {
    if (this.closed || this.credited || !speechSupported()) return;
    if (this.attempt) { this.cancel(); return; }
    clearTimeout(this.feedback);
    const show = (status: SayItFeedback) => {
      this.attempt?.dispose();
      this.attempt = undefined;
      this.set(status);
      this.feedback = setTimeout(() => this.set(status === "hit" ? "credited" : "idle"), 1550);
    };
    const attempt = createSpeechAttempt({
      ...this.target, preferLocal: useStore.getState().settings.onDevice,
      timing: { finishedAnswer: 300, unclear: 650, interimStable: 550 },
      onUpdate: ({ status }) => {
        if (this.attempt !== attempt) return;
        if (status === "nothing" || status === "error" || status === "denied") show(status);
      },
      onCommit: (text, alternatives) => {
        if (this.attempt !== attempt) return;
        const hit = [text, ...alternatives].some((heard) => (!hasNegation(text) || hasNegation(heard))
          && this.target.evaluate(heard) === "complete");
        if (hit) {
          this.credited = true;
          audio.sfx("sparkle"); // the bonus: a bright little chime (recorded; silent until loaded)
          this.award();
        }
        show(hit ? "hit" : "miss");
      },
    });
    this.attempt = attempt;
    this.set("listening");
    attempt.start();
  };

  get awarded() { return this.credited; }
}

/** One count per round, with at most one live cue and one credit for each cue. */
export class SayItRound {
  private cue?: SayItCue;
  private total = 0;

  get count() { return this.total; }
  get result(): { said?: number } { return this.total ? { said: this.total } : {}; }

  open(target: SayItTarget) {
    this.close();
    return this.cue = new SayItCue(target, () => { this.total++; });
  }

  close() {
    this.cue?.close();
    this.cue = undefined;
  }
}
